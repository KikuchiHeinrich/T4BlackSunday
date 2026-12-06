/* Durable click outbox. One key per click avoids cross-tab read/modify/write loss. */
(function () {
  const PREFIX = 't4-coffee-click:v1:';
  class SharedCoffeeStore {
    constructor(config, onChange) {
      this.config = config;
      this.onChange = onChange;
      this.total = null;
      this.memory = new Set();
      this.failed = false;
      this.sending = false;
      this.reading = false;
      this.destroyed = false;
      this.timer = null;
    }
    pending() {
      const ids = new Set(this.memory);
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith(PREFIX)) ids.add(key.slice(PREFIX.length));
        }
      } catch { /* Private browsing can disable storage; keep the in-memory queue. */ }
      return [...ids];
    }
    emit() {
      this.onChange({ total: this.total, pending: this.pending().length, failed: this.failed, sending: this.sending });
    }
    async request(method, body) {
      const response = await fetch(this.config.endpoint, {
        method, headers: { apikey: this.config.publicKey, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
        cache: 'no-store', signal: AbortSignal.timeout(12000)
      });
      if (!response.ok) throw new Error('Coffee service unavailable');
      const data = await response.json();
      if (!Number.isSafeInteger(data.total) || data.total < 0) throw new Error('Invalid counter');
      return data.total;
    }
    async refresh() {
      if (this.reading || this.sending || this.destroyed) return;
      if (this.pending().length) return this.flush();
      this.reading = true;
      try {
        const total = await this.request('GET');
        this.total = Math.max(this.total ?? 0, total);
        this.failed = false;
      } catch { this.failed = true; }
      finally { this.reading = false; this.emit(); }
    }
    add() {
      const id = crypto.randomUUID();
      this.memory.add(id);
      try { localStorage.setItem(PREFIX + id, '1'); } catch { /* Still usable for this visit. */ }
      this.emit();
      if (!this.timer) this.timer = setTimeout(() => { this.timer = null; this.flush(); }, 400);
    }
    async flush() {
      if (this.sending || this.destroyed) return;
      const events = this.pending().slice(0, 50);
      if (!events.length) return;
      this.sending = true; this.emit();
      let succeeded = false;
      try {
        const total = await this.request('POST', { events });
        this.total = Math.max(this.total ?? 0, total);
        for (const id of events) {
          this.memory.delete(id);
          try { localStorage.removeItem(PREFIX + id); } catch { /* No persistent queue. */ }
        }
        this.failed = false; succeeded = true;
      } catch { this.failed = true; }
      finally {
        this.sending = false; this.emit();
        if (succeeded && this.pending().length) this.flush();
      }
    }
    start() {
      this.emit(); this.refresh();
      this.poll = setInterval(() => { if (!document.hidden) this.refresh(); }, 5000);
      this.onOnline = () => this.refresh();
      this.onVisible = () => { if (!document.hidden) this.refresh(); };
      this.onStorage = (event) => {
        if (event.key && event.key.startsWith(PREFIX)) {
          if (!event.newValue) this.memory.delete(event.key.slice(PREFIX.length));
          this.emit();
          // The next poll reconciles the authoritative total across tabs.
        }
      };
      window.addEventListener('online', this.onOnline);
      window.addEventListener('storage', this.onStorage);
      document.addEventListener('visibilitychange', this.onVisible);
    }
    stop() {
      this.destroyed = true; clearInterval(this.poll); clearTimeout(this.timer);
      window.removeEventListener('online', this.onOnline);
      window.removeEventListener('storage', this.onStorage);
      document.removeEventListener('visibilitychange', this.onVisible);
    }
  }
  window.SharedCoffeeStore = SharedCoffeeStore;
})();
