"use client";

import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import {
    AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Code, Eraser, Italic, Link2,
    List, ListOrdered, Minus, Quote, Redo2, Strikethrough, Underline, Undo2,
} from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const extensions = [
    StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: { openOnClick: false, defaultProtocol: "https" },
    }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
];

function initialContent(value: string) {
    if (/^\s*<(?:p|h[2-4]|ul|ol|blockquote|pre|hr)(?:\s|>)/i.test(value)) return value;
    return {
        type: "doc",
        content: value.split(/\r?\n/).map((text) => ({
            type: "paragraph", content: text ? [{ type: "text", text }] : [],
        })),
    };
}

export default function ProductDescriptionEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
    const inputId = useId();
    const [linkOpen, setLinkOpen] = useState(false);
    const [url, setUrl] = useState("");
    const [linkError, setLinkError] = useState("");
    const editor = useEditor({
        extensions,
        content: initialContent(value),
        immediatelyRender: false,
        onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
        editorProps: { attributes: { role: "textbox", "aria-label": "Product description", "aria-multiline": "true",
            class: "min-h-44 px-4 py-3 text-sm leading-6 outline-none [&_p+p]:mt-2 [&_h2]:text-xl [&_h3]:text-lg [&_h4]:text-base [&_h2]:font-semibold [&_h3]:font-semibold [&_h4]:font-semibold [&_ol]:list-decimal [&_ul]:list-disc [&_li]:ml-5 [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_pre]:overflow-auto [&_pre]:rounded [&_pre]:bg-slate-100 [&_pre]:p-2 [&_hr]:my-3 [&_a]:text-brand-blue-dark [&_a]:underline" } },
    });
    const heading = useEditorState({ editor, selector: ({ editor }) =>
        [2, 3, 4].find((level) => editor?.isActive("heading", { level })) ?? 0 });
    const activeMarks = useEditorState({ editor, selector: ({ editor }) => ({
        bold: editor?.isActive("bold"), italic: editor?.isActive("italic"), underline: editor?.isActive("underline"),
        strike: editor?.isActive("strike"), code: editor?.isActive("code"), bulletList: editor?.isActive("bulletList"),
        orderedList: editor?.isActive("orderedList"), blockquote: editor?.isActive("blockquote"),
        link: editor?.isActive("link"),
        align: ["left", "center", "right", "justify"].find((textAlign) => editor?.isActive({ textAlign })),
        canUndo: editor?.can().undo(), canRedo: editor?.can().redo(),
    }) });
    if (!editor || !activeMarks) return <div className="min-h-44 rounded-lg border border-slate-200 bg-white" />;

    const marks = [
        { label: "Bold", icon: Bold, active: activeMarks.bold, run: () => editor.chain().focus().toggleBold().run() },
        { label: "Italic", icon: Italic, active: activeMarks.italic, run: () => editor.chain().focus().toggleItalic().run() },
        { label: "Underline", icon: Underline, active: activeMarks.underline, run: () => editor.chain().focus().toggleUnderline().run() },
        { label: "Strikethrough", icon: Strikethrough, active: activeMarks.strike, run: () => editor.chain().focus().toggleStrike().run() },
        { label: "Inline code", icon: Code, active: activeMarks.code, run: () => editor.chain().focus().toggleCode().run() },
        { label: "Bulleted list", icon: List, active: activeMarks.bulletList, run: () => editor.chain().focus().toggleBulletList().run() },
        { label: "Numbered list", icon: ListOrdered, active: activeMarks.orderedList, run: () => editor.chain().focus().toggleOrderedList().run() },
        { label: "Block quote", icon: Quote, active: activeMarks.blockquote, run: () => editor.chain().focus().toggleBlockquote().run() },
    ];
    const alignments = [{ value: "left", icon: AlignLeft }, { value: "center", icon: AlignCenter },
        { value: "right", icon: AlignRight }, { value: "justify", icon: AlignJustify }];

    function applyLink() {
        if (!editor) return;
        const normalized = url.trim();
        if (!/^https?:\/\/[^\s]+$/i.test(normalized) && !/^mailto:[^\s@]+@[^\s@]+$/i.test(normalized)) {
            setLinkError("Enter a full HTTP, HTTPS, or email link.");
            return;
        }
        editor.chain().focus().extendMarkRange("link").setLink({ href: normalized }).run();
        setLinkOpen(false);
    }

    return <div className="overflow-hidden rounded-lg border border-slate-300 bg-white focus-within:border-brand-blue">
        <div role="group" aria-label="Description formatting" className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 p-2">
            <select aria-label="Text style" className="mr-1 h-8 rounded-md border border-slate-200 bg-white px-2 text-sm"
                value={heading ?? 0} onChange={(event) => {
                    const level = Number(event.target.value);
                    if (level === 2 || level === 3 || level === 4) editor.chain().focus().setHeading({ level }).run();
                    else editor.chain().focus().setParagraph().run();
                }}>
                <option value={0}>Paragraph</option><option value={2}>Heading 2</option>
                <option value={3}>Heading 3</option><option value={4}>Heading 4</option>
            </select>
            {marks.map(({ label, icon: Icon, active, run }) => <Button key={label} type="button"
                variant={active ? "secondary" : "ghost"} size="icon-sm" aria-pressed={Boolean(active)} aria-label={label} title={label}
                onClick={run}><Icon aria-hidden="true" /></Button>)}
            {alignments.map(({ value, icon: Icon }) => <Button key={value} type="button" size="icon-sm"
                variant={activeMarks.align === value ? "secondary" : "ghost"} aria-label={`Align ${value}`} title={`Align ${value}`}
                aria-pressed={activeMarks.align === value} onClick={() => editor.chain().focus().setTextAlign(value).run()}><Icon aria-hidden="true" /></Button>)}
            <Button type="button" variant={activeMarks.link ? "secondary" : "ghost"} size="icon-sm" aria-label="Edit link" title="Edit link"
                aria-expanded={linkOpen} onClick={() => {
                    setUrl(editor.getAttributes("link").href ?? ""); setLinkError(""); setLinkOpen(!linkOpen);
                }}><Link2 aria-hidden="true" /></Button>
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Divider" title="Divider"
                onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus aria-hidden="true" /></Button>
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Clear formatting" title="Clear formatting"
                onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().unsetTextAlign().run()}><Eraser aria-hidden="true" /></Button>
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Undo" title="Undo" disabled={!activeMarks.canUndo}
                onClick={() => editor.chain().focus().undo().run()}><Undo2 aria-hidden="true" /></Button>
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Redo" title="Redo" disabled={!activeMarks.canRedo}
                onClick={() => editor.chain().focus().redo().run()}><Redo2 aria-hidden="true" /></Button>
        </div>
        {linkOpen && <div className="space-y-2 border-b bg-slate-50 p-3">
            <label htmlFor={inputId} className="text-sm font-medium">Link URL</label>
            <div className="flex flex-wrap gap-2">
                <Input id={inputId} value={url} placeholder="https://example.com" className="min-w-44 flex-1"
                    onChange={(event) => { setUrl(event.target.value); setLinkError(""); }}
                    onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); applyLink(); } }} />
                <Button type="button" size="sm" onClick={applyLink}>Apply link</Button>
                {activeMarks.link && <Button type="button" size="sm" variant="outline" onClick={() => {
                    editor.chain().focus().extendMarkRange("link").unsetLink().run(); setLinkOpen(false);
                }}>Remove link</Button>}
            </div>
            {linkError && <p role="alert" className="text-sm text-red-700">{linkError}</p>}
        </div>}
        <EditorContent editor={editor} />
    </div>;
}
