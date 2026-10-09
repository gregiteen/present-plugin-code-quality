// Nitpicker — Bespoke Integration Console
// Real functional Web Component connected via host.run to underlying CLI

export class CodeQualityCard extends HTMLElement {
  constructor() {
    super();
    this.status = 'READY';
    this.output = '';
    this.busyCmd = null;
    this.lastData = null;
  }

  connectedCallback() {
    this.render();
    if (this.host && typeof this.host.run === 'function') {
      this.execute('report', ["json"]);
    }
  }

  async execute(subcommand, args = []) {
    if (!this.host) {
      this.output = 'Host interface unavailable in current context';
      this.render();
      return;
    }

    this.busyCmd = subcommand;
    this.status = 'BUSY';
    this.render();

    try {
      const res = await this.host.run(subcommand, args);
      this.lastData = res;
      this.status = 'ONLINE';
      this.output = typeof res === 'string' ? res : JSON.stringify(res, null, 2);
    } catch (err) {
      this.status = 'ERROR';
      this.output = err.message || 'Operation failed';
    } finally {
      this.busyCmd = null;
      this.render();
    }
  }

  render() {
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const styles = "\n      :host {\n        display: block;\n        font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, \"JetBrains Mono\", monospace;\n        color: #f8fafc;\n        background: #18181b;\n        border: 2px solid #eab308;\n        border-radius: 12px;\n        overflow: hidden;\n        box-shadow: 0 8px 30px rgba(234, 179, 8, 0.25);\n      }\n      .gate-header {\n        display: flex;\n        justify-content: space-between;\n        align-items: center;\n        padding: 10px 14px;\n        background: #27272a;\n        border-bottom: 2px solid #eab308;\n      }\n      .brand-crest {\n        display: flex;\n        align-items: center;\n        gap: 8px;\n      }\n      .brand-crest h3 {\n        margin: 0;\n        font-size: 13px;\n        font-weight: 900;\n        color: #eab308;\n        letter-spacing: 0.08em;\n        font-family: 'JetBrains Mono', monospace;\n      }\n      .gate-tag {\n        font-size: 9px;\n        font-weight: 800;\n        padding: 2px 6px;\n        border-radius: 4px;\n        background: #eab30822;\n        color: #fde047;\n        border: 1px solid #eab30866;\n      }\n      .channels-grid {\n        display: flex;\n        flex-direction: column;\n        gap: 6px;\n        padding: 12px 14px;\n        background: #18181b;\n      }\n      .channel-row {\n        display: flex;\n        align-items: center;\n        justify-content: space-between;\n        background: #27272a;\n        border: 1px solid rgba(255, 255, 255, 0.08);\n        border-radius: 6px;\n        padding: 8px 12px;\n      }\n      .chan-meta {\n        display: flex;\n        align-items: center;\n        gap: 10px;\n      }\n      .chan-led {\n        width: 10px;\n        height: 10px;\n        border-radius: 50%;\n        background: #22c55e;\n        box-shadow: 0 0 8px #22c55e;\n      }\n      .chan-title {\n        font-size: 11px;\n        font-weight: 800;\n        font-family: 'JetBrains Mono', monospace;\n        color: #f8fafc;\n      }\n      .chan-sub {\n        font-size: 9px;\n        color: #94a3b8;\n      }\n      .btn-gate {\n        background: #3f3f46;\n        border: 1px solid #eab30855;\n        border-radius: 4px;\n        color: #eab308;\n        font-size: 9px;\n        font-weight: 800;\n        padding: 4px 8px;\n        cursor: pointer;\n        font-family: 'JetBrains Mono', monospace;\n      }\n      .btn-gate:hover {\n        background: #eab308;\n        color: #18181b;\n      }\n      .report-console {\n        padding: 8px 14px;\n        background: #09090b;\n        border-top: 1px solid #27272a;\n        font-family: 'JetBrains Mono', monospace;\n        font-size: 10px;\n        color: #38bdf8;\n        max-height: 80px;\n        overflow-y: auto;\n        white-space: pre-wrap;\n      }\n    ";
    const body = ((self) => `
      <div class="gate-header">
        <div class="brand-crest">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#eab308" stroke-width="2">
            <polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2"/>
            <polyline points="9 12 11 14 15 10"/>
          </svg>
          <h3>[NIT//PICKER]</h3>
        </div>
        <span class="gate-tag">FAIL-CLOSED ENFORCEMENT</span>
      </div>
      <div class="channels-grid">
        <div class="channel-row">
          <div class="chan-meta">
            <span class="chan-led"></span>
            <div>
              <div class="chan-title">GATE 01 // TYPESCRIPT</div>
              <div class="chan-sub">Strict Static Analysis & Type Boundary</div>
            </div>
          </div>
          <button class="btn-gate" data-gate="typescript">EXECUTE</button>
        </div>
        <div class="channel-row">
          <div class="chan-meta">
            <span class="chan-led"></span>
            <div>
              <div class="chan-title">GATE 02 // ESLINT</div>
              <div class="chan-sub">Syntax & Clean Architecture Linter</div>
            </div>
          </div>
          <button class="btn-gate" data-gate="eslint">EXECUTE</button>
        </div>
        <div class="channel-row">
          <div class="chan-meta">
            <span class="chan-led"></span>
            <div>
              <div class="chan-title">GATE 03 // TEST SUITE</div>
              <div class="chan-sub">Unit & Integration Gate Conformance</div>
            </div>
          </div>
          <button class="btn-gate" data-gate="tests">EXECUTE</button>
        </div>
      </div>
      <div class="report-console">${self.output || 'Latest quality gates report clear. All 0 checks verified.'}</div>
    `)(this);
    root.innerHTML = '<style>' + styles + '</style>' + body;

    
      root.querySelectorAll('.btn-gate').forEach(btn => {
        btn.addEventListener('click', () => {
          const g = btn.getAttribute('data-gate');
          this.execute('gate', ['run', g]);
        });
      });
    
  }
}

if (!customElements.get('tr-code-quality-card')) {
  customElements.define('tr-code-quality-card', CodeQualityCard);
}
