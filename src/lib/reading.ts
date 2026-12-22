import { Marked, Renderer } from 'marked';
import { parse } from 'yaml';
import katex from 'katex';

export interface Note {
  slug: string;
  title: string;
  summary: string;
  description: string;
  date: string;
  updated: string;
  href: string;
  body: string;
}

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', {
  year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
});

export function readNotes(files: Record<string, string>, root: string): Note[] {
  const slugs = new Set<string>();
  return Object.keys(files).sort().map(file => {
    const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(files[file]);
    if (!frontmatter) throw new Error('Missing reading metadata in ' + file);
    const { slug, ...note } = parse(frontmatter[1]);
    const body = files[file].slice(frontmatter[0].length);
    if (!slug || slug.includes('/')) throw new Error('Invalid note slug in ' + file);
    if (slugs.has(slug)) throw new Error('Duplicate note slug "' + slug + '" in ' + file);
    slugs.add(slug);
    return { ...note, slug, href: root + slug + '/', body };
  });
}

// Only join explicit continuation rows in equations marked "reflow".
// Derivations aligned at successive equality signs keep every step.
function singleLine(tex: string) {
  const aligned = /^\\begin\{aligned\}\s*&([\s\S]+?)\s*\\end\{aligned\}$/.exec(tex);
  const joined = aligned?.[1].replace(/\\\\\s*&\\quad(?:\{\})?/g, ' ');
  if (!joined || /&|\\\\/.test(joined)) throw new Error('Invalid reflow equation: ' + tex);
  return joined;
}

// Convert trusted local Markdown at build time. KaTeX supplies both HTML and MathML.
export function renderNote(body: string) {
  const sections: { id: string; label: string }[] = [];
  const anchors = new Set(['page-top', 'note-menu', 'note-index', 'note-title']);
  function registerAnchor(id: string) {
    if (!id || anchors.has(id)) throw new Error('Missing or duplicate note anchor: #' + id);
    anchors.add(id);
  }
  let number = 0;
  const renderer = new Renderer();
  const markdown = new Marked({
    renderer: {
      heading({ text, tokens, depth }) {
        if (depth !== 2) return false;
        const name = text.replace(/^\d+\.\s*/, '');
        const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
        const title = this.parser.parseInline(tokens);
        const label = title.replace(/^\d+\.\s*/, '');
        registerAnchor(id);
        sections.push({ id, label });
        return `<h2 id="${id}"><a href="#${id}">${title}</a></h2>\n`;
      },
      link(token) {
        const html = renderer.link.call(this, token);
        return token.href.startsWith('https://')
          ? html.replace('<a ', '<a target="_blank" rel="noopener noreferrer" ')
          : html;
      },
      table(token) {
        const html = renderer.table.call(this, token);
        return `<div class="table-scroll" tabindex="0">${html}</div>`;
      },
    },
    extensions: [{
      // Capture multiline TeX before Markdown treats a standalone '=' as a heading.
      name: 'displayFormula',
      level: 'block',
      tokenizer(src) {
        const match = /^\$\$\n([\s\S]+?)\n\$\$(?:[ \t]*\{#([\w-]+)( reflow)?\})?(?:\n|$)/.exec(src);
        if (!match) return;
        return { type: 'formula', raw: match[0], tex: match[1].trim(), display: true, id: match[2], reflow: !!match[3] };
      },
    }, {
      name: 'formula',
      level: 'inline',
      start: src => src.indexOf('$'),
      tokenizer(src) {
        const match = /^\$\$([\s\S]+?)\$\$(?:[ \t]*\{#([\w-]+)\})?/.exec(src)
          ?? /^\$([^$\n]+?)\$/.exec(src);
        if (!match) return;
        return { type: 'formula', raw: match[0], tex: match[1].trim(),
          display: match[0].startsWith('$$'), id: match[2] };
      },
      renderer({ tex, display, id, reflow }) {
        const render = (source: string) => katex.renderToString(source, { displayMode: display, throwOnError: true });
        let math = render(tex);
        if (!display) return math;
        if (reflow) {
          math = '<span class="compact-math">' + math + '</span>' +
            '<span class="wide-math">' + render(singleLine(tex)) + '</span>';
        }
        if (id) registerAnchor(id);
        const tag = id ? `<a class="eq-number" href="#${id}">(${++number})</a>` : '';
        return `<span class="equation"${id ? ` id="${id}"` : ''}><span class="formula">${math}</span>${tag}</span>`;
      },
    }],
  });
  const html = markdown.parse(body, { async: false });
  return { sections, html };
}
