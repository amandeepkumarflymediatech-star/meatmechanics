'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import {
  Alignment,
  BlockQuote,
  Bold,
  ClassicEditor,
  Essentials,
  GeneralHtmlSupport,
  Heading,
  HorizontalLine,
  Image,
  ImageCaption,
  ImageInsert,
  ImageStyle,
  ImageToolbar,
  ImageUpload,
  Indent,
  IndentBlock,
  Italic,
  Link,
  List,
  MediaEmbed,
  Paragraph,
  RemoveFormat,
  Strikethrough,
  Table,
  TableToolbar,
  Underline,
  Undo,
  type Editor,
  type FileLoader
} from 'ckeditor5';
import 'ckeditor5/ckeditor5.css';
import {
  FaCheckCircle,
  FaCode,
  FaEraser,
  FaEye,
  FaImage,
  FaLightbulb,
  FaPaintBrush,
  FaPalette,
  FaQuestionCircle,
  FaQuoteLeft,
  FaSpinner,
  FaTable
} from 'react-icons/fa';

interface BlogRichEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

class MeatMechanicsUploadAdapter {
  private loader: FileLoader;

  constructor(loader: FileLoader) {
    this.loader = loader;
  }

  async upload(): Promise<{ default: string }> {
    const file = await this.loader.file;
    if (!file) throw new Error('No file selected');

    const data = new FormData();
    data.append('file', file);

    const res = await fetch('/api/admin/upload/', {
      method: 'POST',
      body: data
    });

    const raw = await res.text();
    let result: { ok?: boolean; url?: string; error?: string } = {};
    try {
      result = JSON.parse(raw) as { ok?: boolean; url?: string; error?: string };
    } catch {
      throw new Error(`Upload failed with HTTP status ${res.status}`);
    }

    if (!res.ok || !result.ok || !result.url) {
      throw new Error(result.error || 'Failed to upload image to server');
    }

    return { default: result.url };
  }

  abort(): void {
    // No-op
  }
}

function CustomUploadAdapterPlugin(editor: Editor) {
  const fileRepo = editor.plugins.get('FileRepository') as {
    createUploadAdapter?: (loader: FileLoader) => MeatMechanicsUploadAdapter;
  };
  fileRepo.createUploadAdapter = (loader: FileLoader) =>
    new MeatMechanicsUploadAdapter(loader);
}

/**
 * Custom Highlight / Background Color Plugin for CKEditor 5.
 * Renders inline highlights as <span style="background-color: ...; ...">.
 */
function CustomHighlightPlugin(editor: Editor) {
  editor.model.schema.extend('$text', {
    allowAttributes: 'customHighlight'
  });

  editor.conversion.for('downcast').attributeToElement({
    model: 'customHighlight',
    view: (value, { writer }) => {
      if (!value) return null as unknown as ReturnType<typeof writer.createAttributeElement>;
      return writer.createAttributeElement(
        'span',
        {
          style: `background-color: ${String(value)}; padding: 0.15em 0.4em; border-radius: 0.25rem;`
        },
        { priority: 7 }
      );
    }
  });

  editor.conversion.for('upcast').elementToAttribute({
    view: {
      name: 'span',
      styles: {
        'background-color': /.+/
      }
    },
    model: {
      key: 'customHighlight',
      value: (viewElement: { getStyle: (name: string) => string | undefined }) =>
        viewElement.getStyle('background-color') || '#fef08a'
    }
  });

  editor.conversion.for('upcast').elementToAttribute({
    view: {
      name: 'mark'
    },
    model: {
      key: 'customHighlight',
      value: (viewElement: { getStyle: (name: string) => string | undefined }) =>
        viewElement.getStyle('background-color') || '#fef08a'
    }
  });
}

const HIGHLIGHT_COLORS = [
  { name: 'Yellow', color: '#fef08a', label: 'Yellow' },
  { name: 'Gold Warm', color: '#fef3c7', label: 'Gold' },
  { name: 'Rose Pink', color: '#fce7f3', label: 'Pink' },
  { name: 'Mint Green', color: '#dcfce7', label: 'Mint' },
  { name: 'Sky Blue', color: '#e0f2fe', label: 'Sky' },
  { name: 'Lavender', color: '#f3e8ff', label: 'Purple' }
];

const BOX_CONTAINERS = [
  {
    name: 'Signature Gold Card',
    bgColor: '#fffbeb',
    borderColor: '#b45309',
    title: 'Signature Highlight',
    badge: 'Gold'
  },
  {
    name: 'Mint Teal Card',
    bgColor: '#f0fdfa',
    borderColor: '#006668',
    title: 'Catering Insights',
    badge: 'Teal'
  },
  {
    name: 'Rose Pink Card',
    bgColor: '#fdf2f8',
    borderColor: '#db2777',
    title: 'Event Highlight',
    badge: 'Pink'
  },
  {
    name: 'Sky Blue Card',
    bgColor: '#f0f9ff',
    borderColor: '#0284c7',
    title: 'Chef Recommendation',
    badge: 'Blue'
  },
  {
    name: 'Lavender Card',
    bgColor: '#faf5ff',
    borderColor: '#7e22ce',
    title: 'Guest Experience',
    badge: 'Purple'
  },
  {
    name: 'Neutral Slate Card',
    bgColor: '#f8fafc',
    borderColor: '#475569',
    title: 'Summary & Key Points',
    badge: 'Slate'
  }
];

export default function BlogRichEditor({
  value = '',
  onChange,
  placeholder = 'Write your article content here...'
}: BlogRichEditorProps) {
  const [mode, setMode] = useState<'visual' | 'html'>('visual');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [notification, setNotification] = useState('');
  const [customColor, setCustomColor] = useState('#fef08a');
  const editorRef = useRef<Editor | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(''), 3000);
    return () => clearTimeout(timer);
  }, [notification]);

  const showNotice = (msg: string) => {
    setNotification(msg);
  };

  const handleModeSwitch = (targetMode: 'visual' | 'html') => {
    if (targetMode === mode) return;

    if (targetMode === 'html') {
      if (editorRef.current) {
        const latestData = editorRef.current.getData();
        if (latestData !== value) {
          onChange(latestData);
        }
      }
      setMode('html');
    } else {
      setMode('visual');
      setTimeout(() => {
        if (editorRef.current && editorRef.current.getData() !== value) {
          editorRef.current.setData(value || '');
        }
      }, 50);
    }
  };

  const insertSnippet = (visualHtml: string, rawHtml?: string) => {
    const htmlToInsert = rawHtml || visualHtml;

    if (mode === 'html') {
      const textarea = textareaRef.current;
      if (textarea) {
        const start = textarea.selectionStart ?? textarea.value.length;
        const end = textarea.selectionEnd ?? textarea.value.length;
        const currentVal = textarea.value || '';
        const updated =
          currentVal.substring(0, start) +
          '\n' +
          htmlToInsert +
          '\n' +
          currentVal.substring(end);
        onChange(updated);

        setTimeout(() => {
          textarea.focus();
          const newPos = start + htmlToInsert.length + 2;
          textarea.setSelectionRange(newPos, newPos);
        }, 50);
      } else {
        onChange((value || '') + '\n' + htmlToInsert);
      }
      showNotice('Snippet inserted into HTML code!');
      return;
    }

    const editor = editorRef.current;
    if (editor) {
      try {
        const viewFragment = editor.data.processor.toView(visualHtml);
        const modelFragment = editor.data.toModel(viewFragment);
        editor.model.insertContent(modelFragment);
        onChange(editor.getData());
        showNotice('Snippet inserted into article!');
      } catch {
        const current = editor.getData();
        const updated = (current ? `${current}\n` : '') + visualHtml;
        editor.setData(updated);
        onChange(updated);
        showNotice('Snippet added to content!');
      }
    } else {
      onChange((value || '') + '\n' + visualHtml);
    }
  };

  const applyBackgroundColor = (color: string | null) => {
    if (mode === 'html') {
      const textarea = textareaRef.current;
      if (!textarea) return;
      const start = textarea.selectionStart ?? 0;
      const end = textarea.selectionEnd ?? 0;
      const currentVal = textarea.value || '';
      const selected = currentVal.substring(start, end) || 'highlighted text';

      const replacement = color
        ? `<span style="background-color: ${color}; padding: 0.15em 0.4em; border-radius: 0.25rem;">${selected}</span>`
        : selected.replace(
            /<span[^>]*style="[^"]*background-color:[^"]*"[^>]*>([\s\S]*?)<\/span>/gi,
            '$1'
          );

      const updated = currentVal.substring(0, start) + replacement + currentVal.substring(end);
      onChange(updated);

      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start, start + replacement.length);
      }, 50);
      showNotice(color ? 'Background color applied to HTML text!' : 'Highlight removed');
      return;
    }

    const editor = editorRef.current;
    if (!editor) return;

    const model = editor.model;
    const selection = model.document.selection;

    model.change((writer) => {
      if (selection.isCollapsed) {
        if (color) {
          writer.setSelectionAttribute('customHighlight', color);
          showNotice('Highlight active for upcoming text!');
        } else {
          writer.removeSelectionAttribute('customHighlight');
          showNotice('Highlight disabled for upcoming text');
        }
      } else {
        for (const range of selection.getRanges()) {
          if (color) {
            writer.setAttribute('customHighlight', color, range);
          } else {
            writer.removeAttribute('customHighlight', range);
          }
        }
        showNotice(color ? 'Highlight applied to selected text!' : 'Highlight cleared');
      }
    });

    onChange(editor.getData());
  };

  const insertColoredBox = (box: (typeof BOX_CONTAINERS)[number]) => {
    const boxHtml = `
<div style="background-color: ${box.bgColor}; border-left: 5px solid ${box.borderColor}; padding: 1.4rem 1.5rem; border-radius: 0.9rem; margin: 1.75rem 0; box-shadow: 0 4px 15px rgba(0,0,0,0.04);">
  <h4 style="margin: 0 0 0.5rem 0; color: ${box.borderColor}; font-size: 1.12rem; font-weight: 800;">${box.title}</h4>
  <p style="margin: 0; color: #1e293b; font-size: 1rem; line-height: 1.75;">
    Write your highlighted content here... Describe menu highlights, catering recommendations, or event planning tips.
  </p>
</div>`;
    insertSnippet(boxHtml, boxHtml);
    showNotice(`${box.name} inserted!`);
  };

  const insertTagInHtml = (openTag: string, closeTag = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? 0;
    const currentVal = textarea.value || '';
    const selected = currentVal.substring(start, end) || 'text';
    const insertion = closeTag ? `${openTag}${selected}${closeTag}` : openTag;
    const updated = currentVal.substring(0, start) + insertion + currentVal.substring(end);
    onChange(updated);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + openTag.length, start + openTag.length + selected.length);
    }, 50);
  };

  const handleQuickImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/admin/upload/', {
        method: 'POST',
        body: formData
      });
      const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (res.ok && data.ok && data.url) {
        const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
        const imgTag = `<figure class="image"><img src="${data.url}" alt="${cleanTitle}" /><figcaption>${cleanTitle} - Meat Mechanics</figcaption></figure>`;
        insertSnippet(imgTag, imgTag);
        showNotice('Image uploaded and inserted!');
      } else {
        showNotice(data.error || 'Image upload failed');
      }
    } catch (err) {
      showNotice(err instanceof Error ? `Upload failed: ${err.message}` : 'Upload failed');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Live SEO stats
  const cleanText = (value || '').replace(/<[^>]*>/g, ' ').trim();
  const wordCount = cleanText ? cleanText.split(/\s+/).filter(Boolean).length : 0;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));
  const h2Count = (value?.match(/<h2/gi) || []).length;
  const h3Count = (value?.match(/<h3/gi) || []).length;
  const h4Count = (value?.match(/<h4/gi) || []).length;
  const tableCount = (value?.match(/<table/gi) || []).length;
  const imageCount = (value?.match(/<img/gi) || []).length;
  const highlightCount = (value?.match(/background-color/gi) || []).length;

  return (
    <div className="mm-editor-wrap">
      {/* Row 1: Mode Switcher + Live SEO Stats */}
      <div className="mm-editor-topbar">
        <div className="mm-editor-mode-tabs">
          <button
            type="button"
            onClick={() => handleModeSwitch('visual')}
            className={`mm-editor-mode-btn ${mode === 'visual' ? 'is-visual-active' : ''}`}
          >
            <FaEye size={12} />
            <span>Visual Editor</span>
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('html')}
            className={`mm-editor-mode-btn ${mode === 'html' ? 'is-html-active' : ''}`}
          >
            <FaCode size={12} />
            <span>HTML Code</span>
          </button>
        </div>

        <div className="mm-editor-stats">
          <span className="mm-stat-pill">
            <span className="mm-stat-dot" />
            {wordCount} words ({readingTime}m read)
          </span>
          <span
            className={`mm-stat-pill ${h2Count > 0 ? 'is-good' : 'is-warn'}`}
            title="SEO Best Practice: Have at least 2-4 H2 main sections"
          >
            H2: <strong>{h2Count}</strong>
          </span>
          <span className={`mm-stat-pill ${h3Count > 0 ? 'is-good' : ''}`}>
            H3: <strong>{h3Count}</strong>
          </span>
          {h4Count > 0 && (
            <span className="mm-stat-pill">
              H4: <strong>{h4Count}</strong>
            </span>
          )}
          {highlightCount > 0 && (
            <span className="mm-stat-pill is-amber">
              <FaPaintBrush size={10} />
              Colors: <strong>{highlightCount}</strong>
            </span>
          )}
          {tableCount > 0 && (
            <span className="mm-stat-pill is-teal">
              Tables: <strong>{tableCount}</strong>
            </span>
          )}
          {imageCount > 0 && (
            <span className="mm-stat-pill is-pink">
              Imgs: <strong>{imageCount}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Row 2: Text Highlight & Colored Box Container Toolbar */}
      <div className="mm-editor-color-bar">
        <div className="mm-editor-toolbar-group">
          <span className="mm-editor-group-label">
            <FaPaintBrush size={11} style={{ color: '#c9a45c' }} />
            Text Highlight:
          </span>
          {HIGHLIGHT_COLORS.map((item) => (
            <button
              key={item.color}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyBackgroundColor(item.color)}
              className="mm-color-chip"
              style={{ backgroundColor: item.color }}
              title={`Highlight selected text with ${item.name}`}
            >
              {item.label}
            </button>
          ))}

          <label
            onMouseDown={(e) => e.preventDefault()}
            className="mm-color-custom-btn"
            title="Pick any custom background color"
          >
            <span className="mm-color-dot" style={{ backgroundColor: customColor }} />
            <span>Custom</span>
            <input
              type="color"
              value={customColor}
              onChange={(e) => {
                setCustomColor(e.target.value);
                applyBackgroundColor(e.target.value);
              }}
            />
          </label>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyBackgroundColor(null)}
            className="mm-color-clear-btn"
            title="Clear background highlight from selected text"
          >
            <FaEraser size={10} />
            <span>Clear</span>
          </button>
        </div>

        <div className="mm-editor-toolbar-group">
          <span className="mm-editor-group-label">
            <FaPalette size={11} style={{ color: '#006668' }} />
            Box Background:
          </span>
          {BOX_CONTAINERS.map((box) => (
            <button
              key={box.name}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insertColoredBox(box)}
              className="mm-box-chip"
              style={{
                backgroundColor: box.bgColor,
                borderColor: box.borderColor,
                color: box.borderColor
              }}
              title={`Insert ${box.name}`}
            >
              <span className="mm-box-dot" style={{ backgroundColor: box.borderColor }} />
              <span>{box.badge} Box</span>
            </button>
          ))}
        </div>
      </div>

      {/* Row 3: SEO Quick Snippets + Insert Image */}
      <div className="mm-editor-snippet-row">
        <div className="mm-editor-toolbar-group">
          <span className="mm-editor-group-label">
            <FaLightbulb size={11} style={{ color: '#d97706' }} />
            SEO Snippets:
          </span>

          <button
            type="button"
            className="mm-snip-btn"
            onClick={() =>
              insertSnippet(
                `<div class="seo-takeaways" style="background: linear-gradient(135deg, #fffbeb 0%, #f0fdfa 100%); border-left: 5px solid #c9a45c; padding: 1.5rem; border-radius: 0.9rem; margin: 1.85rem 0; box-shadow: 0 4px 15px rgba(1, 55, 55, 0.06);">
  <h3 style="margin-top: 0; color: #013737; font-size: 1.25rem; font-weight: 800;">Key Takeaways</h3>
  <ul style="margin-bottom: 0; padding-left: 1.25rem;">
    <li><strong>Authentic Flavour:</strong> Slow-cooked American BBQ, gourmet burgers, and smoky brisket crafted fresh for Melbourne events.</li>
    <li><strong>Fast Setup:</strong> Self-contained mobile food truck &amp; full catering setup across Melbourne &amp; Regional Victoria.</li>
    <li><strong>Flexible Menus:</strong> Custom dietary options including halal, vegan, and gluten-friendly packages.</li>
  </ul>
</div>`
              )
            }
          >
            Key Takeaways
          </button>

          <button
            type="button"
            className="mm-snip-btn"
            onClick={() =>
              insertSnippet(
                `<div class="seo-callout" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 5px solid #006668; padding: 1.25rem 1.5rem; border-radius: 0.9rem; margin: 1.75rem 0;">
  <p style="margin: 0; color: #1e293b; font-weight: 600; font-size: 1rem;">
    <strong>Pitmaster Tip:</strong> Book catering at least 3-4 weeks ahead for weekend weddings and corporate functions to lock in your preferred BBQ menu package and arrival window.
  </p>
</div>`
              )
            }
          >
            Pro Tip Box
          </button>

          <button
            type="button"
            className="mm-snip-btn"
            onClick={() =>
              insertSnippet(
                `<figure class="table" style="margin: 1.75rem 0;">
  <table style="width: 100%; border-collapse: collapse; border: 1px solid #e2e8f0; border-radius: 0.75rem; overflow: hidden;">
    <thead>
      <tr style="background-color: #f8fafc; text-align: left; border-bottom: 2px solid #e2e8f0;">
        <th style="padding: 0.9rem 1rem; font-weight: 700; color: #013737; border: 1px solid #e2e8f0;">Feature</th>
        <th style="padding: 0.9rem 1rem; font-weight: 700; color: #b45309; border: 1px solid #e2e8f0;">Meat Mechanics Catering</th>
        <th style="padding: 0.9rem 1rem; font-weight: 700; color: #64748b; border: 1px solid #e2e8f0;">Standard Drop-Off Catering</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="padding: 0.85rem 1rem; border: 1px solid #e2e8f0; font-weight: 600;">Food Preparation</td>
        <td style="padding: 0.85rem 1rem; border: 1px solid #e2e8f0; color: #047857; font-weight: 700;">Cooked Hot &amp; Fresh On-Site</td>
        <td style="padding: 0.85rem 1rem; border: 1px solid #e2e8f0; color: #64748b;">Pre-cooked in Trays</td>
      </tr>
      <tr style="background-color: #fbfcfe;">
        <td style="padding: 0.85rem 1rem; border: 1px solid #e2e8f0; font-weight: 600;">Service &amp; Cleanup</td>
        <td style="padding: 0.85rem 1rem; border: 1px solid #e2e8f0; color: #047857; font-weight: 700;">Full Crew &amp; Self-Contained Truck</td>
        <td style="padding: 0.85rem 1rem; border: 1px solid #e2e8f0; color: #64748b;">Host Handles Serving &amp; Bins</td>
      </tr>
    </tbody>
  </table>
</figure>`
              )
            }
          >
            <FaTable size={11} />
            <span>Table</span>
          </button>

          <button
            type="button"
            className="mm-snip-btn"
            onClick={() =>
              insertSnippet(
                `<div class="seo-faq-section" style="margin: 2rem 0;">
  <h3 style="color: #013737; font-size: 1.45rem; font-weight: 800; margin-bottom: 1rem;">Frequently Asked Questions</h3>
  <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 0.9rem; padding: 1.2rem; margin-bottom: 0.85rem;">
    <h4 style="margin: 0 0 0.45rem 0; color: #013737; font-size: 1.05rem; font-weight: 700;">How many guests can Meat Mechanics cater for?</h4>
    <p style="margin: 0; color: #475569; font-size: 0.95rem;">Our food trucks and catering crew comfortably serve intimate private gatherings of 40 guests through to large corporate functions of 500+ attendees.</p>
  </div>
  <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 0.9rem; padding: 1.2rem;">
    <h4 style="margin: 0 0 0.45rem 0; color: #013737; font-size: 1.05rem; font-weight: 700;">Do you offer vegetarian and dietary options?</h4>
    <p style="margin: 0; color: #475569; font-size: 0.95rem;">Yes. We offer vegan patties, gluten-friendly buns, fresh salads, and customizable allergen-conscious sides upon request.</p>
  </div>
</div>`
              )
            }
          >
            <FaQuestionCircle size={11} />
            <span>FAQ Block</span>
          </button>

          <button
            type="button"
            className="mm-snip-btn"
            onClick={() =>
              insertSnippet(
                `<div class="seo-author-quote" style="border: 2px dashed #006668; background-color: #f0fdfa; border-radius: 1rem; padding: 1.35rem; margin: 1.75rem 0;">
  <p style="margin: 0 0 0.65rem 0; font-style: italic; color: #013737; font-size: 1.05rem; line-height: 1.6;">
    "Great event catering is about more than feeding a crowd—bringing a live BBQ kitchen right to your guests turns dinner into the highlight of the night."
  </p>
  <div style="font-weight: 800; color: #006668; font-size: 0.82rem; text-transform: uppercase; letter-spacing: 0.05em;">
    — Meat Mechanics Kitchen &amp; Events Team (Melbourne)
  </div>
</div>`
              )
            }
          >
            <FaQuoteLeft size={10} />
            <span>Quote Box</span>
          </button>
        </div>

        <div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleQuickImageUpload}
            accept="image/*"
            style={{ display: 'none' }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingImage}
            className="mm-insert-img-btn"
            title="Upload an image and insert it into the article"
          >
            {uploadingImage ? (
              <>
                <FaSpinner className="mm-spin" size={11} />
                <span>Uploading...</span>
              </>
            ) : (
              <>
                <FaImage size={11} style={{ color: '#006668' }} />
                <span>+ Insert Image</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {notification && (
        <div className="mm-editor-notice">
          <FaCheckCircle size={12} />
          <span>{notification}</span>
        </div>
      )}

      {/* HTML Code Helper Toolbar */}
      {mode === 'html' && (
        <div className="mm-html-helper-bar">
          <span className="mm-html-helper-label">HTML Helper:</span>
          <button type="button" onClick={() => insertTagInHtml('<h2>', '</h2>')}>
            &lt;h2&gt;
          </button>
          <button type="button" onClick={() => insertTagInHtml('<h3>', '</h3>')}>
            &lt;h3&gt;
          </button>
          <button type="button" onClick={() => insertTagInHtml('<h4>', '</h4>')}>
            &lt;h4&gt;
          </button>
          <button type="button" onClick={() => insertTagInHtml('<p>', '</p>')}>
            &lt;p&gt;
          </button>
          <button type="button" onClick={() => insertTagInHtml('<strong>', '</strong>')}>
            &lt;strong&gt;
          </button>
          <button type="button" onClick={() => insertTagInHtml('<blockquote>', '</blockquote>')}>
            &lt;blockquote&gt;
          </button>
          <button
            type="button"
            onClick={() =>
              insertTagInHtml(
                '<a href="https://meatmechanics.com.au/" target="_blank" rel="noopener noreferrer">',
                '</a>'
              )
            }
          >
            &lt;a link&gt;
          </button>
          <button
            type="button"
            onClick={() =>
              insertTagInHtml(
                `<span style="background-color: ${customColor}; padding: 0.15em 0.4em; border-radius: 0.25rem;">`,
                '</span>'
              )
            }
          >
            &lt;span bg-color&gt;
          </button>
          <button type="button" onClick={() => insertTagInHtml('<ul>\n  <li>', '</li>\n</ul>')}>
            &lt;ul&gt;
          </button>
          <button type="button" onClick={() => insertTagInHtml('<ol>\n  <li>', '</li>\n</ol>')}>
            &lt;ol&gt;
          </button>
        </div>
      )}

      {/* Visual CKEditor Canvas */}
      <div style={{ display: mode === 'visual' ? 'block' : 'none' }} className="mm-ck-host">
        <CKEditor
          editor={ClassicEditor}
          data={value || ''}
          config={{
            licenseKey: 'GPL',
            placeholder,
            extraPlugins: [CustomUploadAdapterPlugin, CustomHighlightPlugin],
            plugins: [
              Essentials,
              Paragraph,
              Heading,
              Bold,
              Italic,
              Underline,
              Strikethrough,
              Link,
              List,
              Indent,
              IndentBlock,
              BlockQuote,
              Image,
              ImageToolbar,
              ImageCaption,
              ImageStyle,
              ImageInsert,
              ImageUpload,
              Table,
              TableToolbar,
              Alignment,
              MediaEmbed,
              HorizontalLine,
              RemoveFormat,
              GeneralHtmlSupport,
              Undo
            ],
            toolbar: {
              items: [
                'heading',
                '|',
                'bold',
                'italic',
                'underline',
                'strikethrough',
                'removeFormat',
                '|',
                'link',
                'alignment',
                '|',
                'bulletedList',
                'numberedList',
                'outdent',
                'indent',
                '|',
                'uploadImage',
                'insertTable',
                'blockQuote',
                'horizontalLine',
                'mediaEmbed',
                '|',
                'undo',
                'redo'
              ],
              shouldNotGroupWhenFull: true
            },
            heading: {
              options: [
                { model: 'paragraph', title: 'Paragraph', class: 'ck-heading_paragraph' },
                {
                  model: 'heading2',
                  view: 'h2',
                  title: 'Heading 2 (H2 - Main Section)',
                  class: 'ck-heading_heading2'
                },
                {
                  model: 'heading3',
                  view: 'h3',
                  title: 'Heading 3 (H3 - Sub-section)',
                  class: 'ck-heading_heading3'
                },
                {
                  model: 'heading4',
                  view: 'h4',
                  title: 'Heading 4 (H4 - Detail Point)',
                  class: 'ck-heading_heading4'
                }
              ]
            },
            table: {
              contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells']
            },
            image: {
              toolbar: [
                'imageStyle:inline',
                'imageStyle:block',
                'imageStyle:side',
                '|',
                'toggleImageCaption',
                'imageTextAlternative'
              ]
            },
            htmlSupport: {
              allow: [
                {
                  name: /.*/,
                  attributes: true,
                  classes: true,
                  styles: true
                }
              ]
            }
          }}
          onReady={(editor) => {
            editorRef.current = editor;
          }}
          onChange={(_, editor) => {
            const data = editor.getData();
            onChange(data);
          }}
        />
      </div>

      {/* HTML Source Code Mode */}
      {mode === 'html' && (
        <div className="mm-html-code-pane">
          <textarea
            ref={textareaRef}
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Paste or write raw HTML here..."
            rows={20}
            className="mm-html-code-textarea"
            spellCheck={false}
          />
          <div className="mm-html-code-footer">
            <span>Tip: All custom HTML tags, classes, and inline styles are preserved.</span>
            <span>
              Lines: {(value || '').split('\n').length} | Characters: {(value || '').length}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
