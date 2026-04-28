import './index.css';
import { marked, Renderer, Tokens } from 'marked';
import DOMPurify from 'dompurify';
import Prism from 'prismjs';
import mermaid from 'mermaid';
import katex from 'katex';

// Import Prism languages (only safe ones without dependencies)
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-markdown';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-diff';

// Initialize Mermaid
mermaid.initialize({
  startOnLoad: false,
  theme: 'default',
  securityLevel: 'loose',
});

// Sample markdown content
const sampleMarkdown = `# Welcome to Markdown Editor

A powerful **Markdown** editor with live preview, syntax highlighting, and more.

## Features

- **Live Preview** - See your changes instantly
- **Syntax Highlighting** - Beautiful code blocks
- **Diagrams** - Mermaid charts support
- **Math** - KaTeX formula support
- **Export** - HTML and PDF export

## Code Example

\`\`\`typescript
function greet(name: string): string {
  return \`Hello, \${name}!\`;
}

const message = greet("World");
console.log(message);
\`\`\`

## Mermaid Diagram

\`\`\`mermaid
graph TD
    A[Start] --> B{Is it?}
    B -->|Yes| C[OK]
    B -->|No| D[End]
\`\`\`

## Math Formula

Inline: $E = mc^2$

Block:

$$
\\int_{0}^{\\infty} e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}
$$

## Table

| Feature | Status |
|---------|--------|
| Editor | ✅ |
| Preview | ✅ |
| Export | ✅ |

## Blockquote

> This is a blockquote. It can span multiple lines
> and will be styled nicely.

## Lists

- Item one
- Item two
  - Nested item
  - Another nested item
- Item three

## Links

Check out [GitHub](https://github.com) for more.

---

*Start editing to see the magic!*
`;

interface AppState {
  theme: 'light' | 'dark';
  syncScroll: boolean;
  showToc: boolean;
  tocOpen: boolean;
  fileName: string;
}

class MarkdownEditor {
  private editor!: HTMLTextAreaElement;
  private preview!: HTMLElement;
  private state: AppState;
  private isEditorScrolling = false;
  private isPreviewScrolling = false;

  constructor() {
    this.state = {
      theme: this.getStoredTheme(),
      syncScroll: true,
      showToc: true,
      tocOpen: false,
      fileName: 'untitled.md',
    };

    this.applyTheme(this.state.theme);
    this.setupMarked();
    this.render();
    this.bindElements();
    this.init();
  }

  private getStoredTheme(): 'light' | 'dark' {
    const stored = localStorage.getItem('md-editor-theme');
    if (stored === 'dark' || stored === 'light') return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  private applyTheme(theme: 'light' | 'dark') {
    document.body.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('md-editor-theme', theme);
    
    mermaid.initialize({
      startOnLoad: false,
      theme: theme === 'dark' ? 'dark' : 'default',
      securityLevel: 'loose',
    });
  }

  private escapeHtml(text: string): string {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };
    return text.replace(/[&<>"']/g, (m) => map[m]);
  }

  private setupMarked(): void {
    const renderer = new Renderer();
    
    // Custom code block renderer
    renderer.code = ({ text, lang }: Tokens.Code): string => {
      const language = lang || 'plaintext';
      
      if (lang === 'mermaid') {
        return `<pre class="mermaid">${this.escapeHtml(text)}</pre>`;
      }

      let highlighted: string;
      try {
        if (Prism.languages[language]) {
          highlighted = Prism.highlight(text, Prism.languages[language], language);
        } else {
          highlighted = this.escapeHtml(text);
        }
      } catch {
        highlighted = this.escapeHtml(text);
      }
      
      return `<pre><code class="language-${language}">${highlighted}</code></pre>`;
    };

    marked.use({
      renderer,
      breaks: false,
      gfm: true,
    });
  }

  private bindElements(): void {
    this.editor = document.getElementById('editor') as HTMLTextAreaElement;
    this.preview = document.getElementById('preview') as HTMLElement;
  }

  private render(): void {
    const app = document.getElementById('app');
    if (!app) return;

    app.innerHTML = `
      ${this.renderToolbar()}
      <div class="editor-container">
        <div class="editor-pane">
          <div class="pane-header">
            <span class="pane-title">
              Editor
              <span class="file-name-container">
                <input type="text" id="file-name" class="file-name-input" value="${this.state.fileName}" spellcheck="false">
              </span>
            </span>
            <span id="word-count">0 words</span>
          </div>
          <div class="pane-content">
            <textarea 
              id="editor" 
              class="editor-textarea" 
              placeholder="Start writing Markdown..."
              spellcheck="false"
            ></textarea>
          </div>
        </div>
        <div class="editor-pane">
          <div class="pane-header">
            <span>Preview</span>
          </div>
          <div class="pane-content">
            <div id="preview" class="preview"></div>
          </div>
        </div>
      </div>
      ${this.renderToc()}
      ${this.renderStatsBar()}
      ${this.renderDropOverlay()}
    `;
  }

  private renderToolbar(): string {
    const themeIcon = this.state.theme === 'dark' 
      ? '<path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" stroke-linecap="round" stroke-linejoin="round"/>'
      : '<path d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" stroke-linecap="round" stroke-linejoin="round"/>';
    
    return `
      <div class="toolbar">
        <div class="toolbar-group">
          <button class="toolbar-btn" id="btn-bold" title="Bold (Ctrl+B)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M6 4h8a4 4 0 014 4 4 4 0 01-4 4H6z M6 12h9a4 4 0 014 4 4 4 0 01-4 4H6z"/>
            </svg>
          </button>
          <button class="toolbar-btn" id="btn-italic" title="Italic (Ctrl+I)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/>
            </svg>
          </button>
          <button class="toolbar-btn" id="btn-strikethrough" title="Strikethrough">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M16 4H9a3 3 0 100 6h6a3 3 0 110 6H8"/><line x1="4" y1="12" x2="20" y2="12"/>
            </svg>
          </button>
        </div>
        
        <div class="toolbar-divider"></div>
        
        <div class="toolbar-group">
          <button class="toolbar-btn" id="btn-h1" title="Heading 1">H1</button>
          <button class="toolbar-btn" id="btn-h2" title="Heading 2">H2</button>
          <button class="toolbar-btn" id="btn-h3" title="Heading 3">H3</button>
        </div>
        
        <div class="toolbar-divider"></div>
        
        <div class="toolbar-group">
          <button class="toolbar-btn" id="btn-link" title="Link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/>
              <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>
            </svg>
          </button>
          <button class="toolbar-btn" id="btn-code" title="Code">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
            </svg>
          </button>
          <button class="toolbar-btn" id="btn-quote" title="Quote">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V21z"/>
              <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3z"/>
            </svg>
          </button>
          <button class="toolbar-btn" id="btn-list" title="Bullet List">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
              <line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
            </svg>
          </button>
          <button class="toolbar-btn" id="btn-ol" title="Numbered List">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/>
              <path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>
            </svg>
          </button>
          <button class="toolbar-btn" id="btn-table" title="Table">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/>
            </svg>
          </button>
        </div>
        
        <div class="toolbar-divider"></div>
        
        <div class="toolbar-group">
          <button class="toolbar-btn ${this.state.syncScroll ? 'active' : ''}" id="btn-sync" title="Sync Scroll">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/>
            </svg>
          </button>
          <button class="toolbar-btn ${this.state.tocOpen ? 'active' : ''}" id="btn-toc" title="Table of Contents">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="18" y2="18"/>
            </svg>
          </button>
          <button class="toolbar-btn" id="btn-br" title="Line Break (Markdown: two spaces + Enter)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 10l-5 5 5 5"/><path d="M20 4v7a4 4 0 01-4 4H4"/>
            </svg>
          </button>
        </div>
        
        <div style="flex: 1;"></div>
        
        <div class="toolbar-group">
          <button class="toolbar-btn" id="btn-open" title="Open Markdown File">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/>
              <polyline points="12 11 12 17"/><polyline points="9 14 12 11 15 14"/>
            </svg>
          </button>
          <input type="file" id="file-input" accept=".md,.markdown,.txt" style="display: none;">
          <button class="toolbar-btn" id="btn-export-html" title="Export Markdown">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
          </button>
          <button class="toolbar-btn" id="btn-print" title="Print / Export PDF">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/>
              <rect x="6" y="14" width="12" height="8"/>
            </svg>
          </button>
          <button class="toolbar-btn" id="btn-theme" title="Toggle Theme">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              ${themeIcon}
            </svg>
          </button>
        </div>
      </div>
    `;
  }

  private renderToc(): string {
    return `
      <div id="toc-container" class="toc-container ${this.state.tocOpen ? 'open' : ''}">
        <div class="toc-title">Table of Contents</div>
        <ul id="toc-list" class="toc-list"></ul>
      </div>
    `;
  }

  private renderStatsBar(): string {
    return `
      <div id="stats-bar" class="stats-bar">
        <span id="stats-words">0 words</span>
        <span id="stats-chars">0 characters</span>
        <span id="stats-lines">0 lines</span>
      </div>
    `;
  }

  private renderDropOverlay(): string {
    return `
      <div id="drop-overlay" class="drop-overlay">
        <div class="drop-message">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="12" y1="18" x2="12" y2="12"/>
            <line x1="9" y1="15" x2="15" y2="15"/>
          </svg>
          <p>Drop a .md file to open</p>
        </div>
      </div>
    `;
  }

  private init(): void {
    this.setupEventListeners();
    
    // Set initial content
    this.editor.value = sampleMarkdown;
    this.renderPreview();
    this.updateStats();
  }

  private setupEventListeners(): void {
    // Editor input
    this.editor.addEventListener('input', () => {
      this.renderPreview();
      this.updateStats();
    });

    // Editor scroll for sync
    this.editor.addEventListener('scroll', () => {
      if (this.state.syncScroll && !this.isPreviewScrolling) {
        this.isEditorScrolling = true;
        this.syncScroll(this.editor, this.preview);
        setTimeout(() => { this.isEditorScrolling = false; }, 50);
      }
    });

    // Preview scroll for sync
    this.preview.addEventListener('scroll', () => {
      if (this.state.syncScroll && !this.isEditorScrolling) {
        this.isPreviewScrolling = true;
        this.syncScroll(this.preview, this.editor);
        setTimeout(() => { this.isPreviewScrolling = false; }, 50);
      }
    });

    // Toolbar buttons
    document.getElementById('btn-bold')?.addEventListener('click', () => this.insertFormat('**', '**'));
    document.getElementById('btn-italic')?.addEventListener('click', () => this.insertFormat('*', '*'));
    document.getElementById('btn-strikethrough')?.addEventListener('click', () => this.insertFormat('~~', '~~'));
    document.getElementById('btn-h1')?.addEventListener('click', () => this.insertLinePrefix('# '));
    document.getElementById('btn-h2')?.addEventListener('click', () => this.insertLinePrefix('## '));
    document.getElementById('btn-h3')?.addEventListener('click', () => this.insertLinePrefix('### '));
    document.getElementById('btn-link')?.addEventListener('click', () => this.insertLink());
    document.getElementById('btn-code')?.addEventListener('click', () => this.insertCode());
    document.getElementById('btn-quote')?.addEventListener('click', () => this.insertLinePrefix('> '));
    document.getElementById('btn-list')?.addEventListener('click', () => this.insertLinePrefix('- '));
    document.getElementById('btn-ol')?.addEventListener('click', () => this.insertLinePrefix('1. '));
    document.getElementById('btn-table')?.addEventListener('click', () => this.insertTable());
    
    // Sync scroll toggle
    document.getElementById('btn-sync')?.addEventListener('click', () => {
      this.state.syncScroll = !this.state.syncScroll;
      document.getElementById('btn-sync')?.classList.toggle('active', this.state.syncScroll);
    });

    // TOC toggle
    document.getElementById('btn-toc')?.addEventListener('click', () => {
      this.state.tocOpen = !this.state.tocOpen;
      document.getElementById('toc-container')?.classList.toggle('open', this.state.tocOpen);
      document.getElementById('btn-toc')?.classList.toggle('active', this.state.tocOpen);
    });

    // Line break (two spaces + Enter for Markdown)
    document.getElementById('btn-br')?.addEventListener('click', () => {
      const start = this.editor.selectionStart;
      const end = this.editor.selectionEnd;
      const text = this.editor.value;
      // Insert two spaces before newline for Markdown hard line break
      this.editor.value = text.substring(0, start) + '  \n' + text.substring(end);
      this.editor.selectionStart = this.editor.selectionEnd = start + 3;
      this.editor.focus();
      this.renderPreview();
      this.updateStats();
    });

    // Theme toggle
    document.getElementById('btn-theme')?.addEventListener('click', () => {
      this.state.theme = this.state.theme === 'dark' ? 'light' : 'dark';
      this.applyTheme(this.state.theme);
      this.updateToolbarThemeIcon();
      this.renderPreview();
    });

    // Export HTML
    // Open file
    const fileInput = document.getElementById('file-input') as HTMLInputElement;
    document.getElementById('btn-open')?.addEventListener('click', () => {
      fileInput?.click();
    });
    fileInput?.addEventListener('change', async (e) => {
      const target = e.target as HTMLInputElement;
      const file = target.files?.[0];
      if (file) {
        const text = await file.text();
        this.editor.value = text;
        this.state.fileName = file.name;
        this.updateFileNameDisplay();
        this.renderPreview();
        this.updateStats();
      }
      // Reset input so same file can be opened again
      target.value = '';
    });

    // File name input
    document.getElementById('file-name')?.addEventListener('change', (e) => {
      const target = e.target as HTMLInputElement;
      let fileName = target.value.trim() || 'untitled.md';
      // Ensure .md extension
      if (!fileName.match(/\.(md|markdown)$/i)) {
        fileName += '.md';
      }
      this.state.fileName = fileName;
      target.value = fileName;
    });

    document.getElementById('btn-export-html')?.addEventListener('click', () => this.exportMarkdown());

    // Print/PDF
    document.getElementById('btn-print')?.addEventListener('click', () => window.print());

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key.toLowerCase()) {
          case 'b':
            e.preventDefault();
            this.insertFormat('**', '**');
            break;
          case 'i':
            e.preventDefault();
            this.insertFormat('*', '*');
            break;
          case 'k':
            e.preventDefault();
            this.insertLink();
            break;
        }
      }
    });

    // Drag and drop
    this.setupDragDrop();

    // TOC link clicks
    document.getElementById('toc-list')?.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains('toc-link')) {
        e.preventDefault();
        const href = target.getAttribute('href');
        if (href) {
          const element = document.querySelector(href);
          element?.scrollIntoView({ behavior: 'smooth' });
        }
      }
    });
  }

  private syncScroll(source: HTMLElement, target: HTMLElement): void {
    // Calculate scroll percentage based on source
    const sourceScrollable = source;
    const targetScrollable = target;
    
    const sourceScrollableHeight = sourceScrollable.scrollHeight - sourceScrollable.clientHeight;
    const targetScrollableHeight = targetScrollable.scrollHeight - targetScrollable.clientHeight;
    
    // Avoid division by zero
    if (sourceScrollableHeight <= 0 || targetScrollableHeight <= 0) return;
    
    const percentage = sourceScrollable.scrollTop / sourceScrollableHeight;
    targetScrollable.scrollTop = percentage * targetScrollableHeight;
  }

  private processMath(text: string): string {
    // Block math: $$...$$
    text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_match, formula) => {
      try {
        return katex.renderToString(formula.trim(), { displayMode: true, throwOnError: false });
      } catch {
        return `<span class="katex-error">Invalid math</span>`;
      }
    });
    
    // Inline math: $...$
    text = text.replace(/\$([^$\n]+?)\$/g, (_match, formula) => {
      try {
        return katex.renderToString(formula.trim(), { displayMode: false, throwOnError: false });
      } catch {
        return `<span class="katex-error">Invalid math</span>`;
      }
    });
    
    return text;
  }

  private renderPreview(): void {
    const markdown = this.editor.value;
    let html = marked.parse(markdown) as string;
    
    // Process math before DOMPurify
    html = this.processMath(html);
    
    const cleanHtml = DOMPurify.sanitize(html, {
      ADD_ATTR: ['target', 'class'],
    });
    
    this.preview.innerHTML = cleanHtml;
    
    // Render Mermaid diagrams
    this.renderMermaid();
    
    // Update TOC
    this.updateToc();
  }

  private async renderMermaid(): Promise<void> {
    const mermaidBlocks = this.preview.querySelectorAll('pre.mermaid');
    
    for (let i = 0; i < mermaidBlocks.length; i++) {
      const block = mermaidBlocks[i] as HTMLElement;
      const id = `mermaid-${Date.now()}-${i}`;
      
      try {
        const { svg } = await mermaid.render(id, block.textContent || '');
        block.innerHTML = svg;
        block.classList.add('mermaid-rendered');
      } catch (error) {
        block.innerHTML = `<div class="text-red-500 p-2">Mermaid error: ${this.escapeHtml(String(error))}</div>`;
      }
    }
  }

  private updateToc(): void {
    const tocList = document.getElementById('toc-list');
    if (!tocList) return;
    
    const headings = this.preview.querySelectorAll('h1, h2, h3, h4, h5, h6');
    tocList.innerHTML = '';
    
    headings.forEach((heading, index) => {
      const el = heading as HTMLElement;
      const level = parseInt(el.tagName[1]);
      const id = `heading-${index}`;
      
      el.id = id;
      
      const li = document.createElement('li');
      li.className = 'toc-item';
      li.innerHTML = `<a href="#${id}" class="toc-link level-${level}">${el.textContent}</a>`;
      tocList.appendChild(li);
    });
  }

  private updateStats(): void {
    const text = this.editor.value;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    const lines = text.split('\n').length;
    
    const wordCountEl = document.getElementById('word-count');
    const wordsEl = document.getElementById('stats-words');
    const charsEl = document.getElementById('stats-chars');
    const linesEl = document.getElementById('stats-lines');
    
    if (wordCountEl) wordCountEl.textContent = `${words} words`;
    if (wordsEl) wordsEl.textContent = `${words} words`;
    if (charsEl) charsEl.textContent = `${chars} characters`;
    if (linesEl) linesEl.textContent = `${lines} lines`;
  }

  private setupDragDrop(): void {
    const dropOverlay = document.getElementById('drop-overlay');
    if (!dropOverlay) return;
    
    document.addEventListener('dragenter', (e) => {
      e.preventDefault();
      dropOverlay.classList.add('active');
    });
    
    document.addEventListener('dragleave', (e) => {
      if (e.target === dropOverlay) {
        dropOverlay.classList.remove('active');
      }
    });
    
    document.addEventListener('dragover', (e) => {
      e.preventDefault();
    });
    
    document.addEventListener('drop', async (e) => {
      e.preventDefault();
      dropOverlay.classList.remove('active');
      
      const file = e.dataTransfer?.files[0];
      if (file && (file.name.endsWith('.md') || file.name.endsWith('.markdown'))) {
        try {
          const text = await file.text();
          this.editor.value = text;
          this.renderPreview();
          this.updateStats();
        } catch (error) {
          console.error('Error reading file:', error);
        }
      }
    });
  }

  private insertFormat(prefix: string, suffix: string): void {
    const start = this.editor.selectionStart;
    const end = this.editor.selectionEnd;
    const text = this.editor.value;
    const selected = text.substring(start, end);
    
    this.editor.value = text.substring(0, start) + prefix + selected + suffix + text.substring(end);
    this.editor.selectionStart = start + prefix.length;
    this.editor.selectionEnd = end + prefix.length;
    this.editor.focus();
    this.renderPreview();
    this.updateStats();
  }

  private insertLinePrefix(prefix: string): void {
    const start = this.editor.selectionStart;
    const text = this.editor.value;
    
    let lineStart = start;
    while (lineStart > 0 && text[lineStart - 1] !== '\n') {
      lineStart--;
    }
    
    this.editor.value = text.substring(0, lineStart) + prefix + text.substring(lineStart);
    this.editor.selectionStart = this.editor.selectionEnd = start + prefix.length;
    this.editor.focus();
    this.renderPreview();
    this.updateStats();
  }

  private insertLink(): void {
    const start = this.editor.selectionStart;
    const end = this.editor.selectionEnd;
    const text = this.editor.value;
    const selected = text.substring(start, end) || 'link text';
    
    const insertion = `[${selected}](url)`;
    this.editor.value = text.substring(0, start) + insertion + text.substring(end);
    this.editor.selectionStart = start + selected.length + 3;
    this.editor.selectionEnd = start + selected.length + 6;
    this.editor.focus();
    this.renderPreview();
    this.updateStats();
  }

  private insertCode(): void {
    const start = this.editor.selectionStart;
    const end = this.editor.selectionEnd;
    const text = this.editor.value;
    const selected = text.substring(start, end);
    
    if (selected.includes('\n')) {
      const insertion = `\n\`\`\`\n${selected}\n\`\`\`\n`;
      this.editor.value = text.substring(0, start) + insertion + text.substring(end);
    } else {
      const insertion = `\`${selected || 'code'}\``;
      this.editor.value = text.substring(0, start) + insertion + text.substring(end);
      this.editor.selectionStart = start + 1;
      this.editor.selectionEnd = start + 1 + (selected.length || 4);
    }
    this.editor.focus();
    this.renderPreview();
    this.updateStats();
  }

  private insertTable(): void {
    const start = this.editor.selectionStart;
    const text = this.editor.value;
    
    const insertion = `\n| Header 1 | Header 2 | Header 3 |\n|----------|----------|----------|\n| Cell 1   | Cell 2   | Cell 3   |\n| Cell 4   | Cell 5   | Cell 6   |\n`;
    
    this.editor.value = text.substring(0, start) + insertion + text.substring(start);
    this.editor.selectionStart = this.editor.selectionEnd = start + insertion.length;
    this.editor.focus();
    this.renderPreview();
    this.updateStats();
  }

  private exportMarkdown(): void {
    const markdown = this.editor.value;
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = this.state.fileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  private updateFileNameDisplay(): void {
    const input = document.getElementById('file-name') as HTMLInputElement;
    if (input) {
      input.value = this.state.fileName;
    }
  }

  private updateToolbarThemeIcon(): void {
    const btn = document.getElementById('btn-theme');
    if (!btn) return;
    
    const icon = this.state.theme === 'dark'
      ? '<path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" stroke-linecap="round" stroke-linejoin="round"/>'
      : '<path d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" stroke-linecap="round" stroke-linejoin="round"/>';
    
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${icon}</svg>`;
  }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  new MarkdownEditor();
});
