import { Fragment } from "react";

const INLINE_MARKDOWN = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*]+\*|_[^_]+_|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;

function renderInline(source, keyPrefix) {
  const normalized = String(source).replace(/\\([*_`])/g, "$1");
  return normalized.split(INLINE_MARKDOWN).filter(Boolean).map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if ((part.startsWith("**") && part.endsWith("**")) || (part.startsWith("__") && part.endsWith("__"))) {
      return <strong className="font-semibold text-emerald-100" key={key}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[0.9em] text-emerald-200" key={key}>{part.slice(1, -1)}</code>;
    }
    if ((part.startsWith("*") && part.endsWith("*")) || (part.startsWith("_") && part.endsWith("_"))) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (link) {
      return <a className="text-emerald-300 underline underline-offset-2 hover:text-emerald-200" href={link[2]} key={key} rel="noreferrer" target="_blank">{link[1]}</a>;
    }
    return <Fragment key={key}>{part}</Fragment>;
  });
}

export default function AssistantMessageContent({ content }) {
  const lines = String(content || "").split(/\r?\n/);
  const blocks = [];
  let paragraph = [];
  let list = [];
  let listType = null;
  let code = null;

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: "paragraph", lines: paragraph });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      blocks.push({ type: listType, items: list });
      list = [];
      listType = null;
    }
  };

  lines.forEach((line) => {
    if (line.trim().startsWith("```")) {
      flushParagraph();
      flushList();
      if (code === null) code = [];
      else {
        blocks.push({ type: "code", text: code.join("\n") });
        code = null;
      }
      return;
    }
    if (code !== null) {
      code.push(line);
      return;
    }
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const item = ordered || unordered;
    if (item) {
      flushParagraph();
      const nextType = ordered ? "ol" : "ul";
      if (listType && listType !== nextType) flushList();
      listType = nextType;
      list.push(item[1]);
    } else if (!line.trim()) {
      flushParagraph();
      flushList();
    } else {
      flushList();
      paragraph.push(line);
    }
  });
  if (code !== null) blocks.push({ type: "code", text: code.join("\n") });
  flushParagraph();
  flushList();

  return <div className="space-y-2.5">{blocks.map((block, index) => {
    if (block.type === "code") {
      return <pre className="overflow-x-auto rounded-lg border border-white/10 bg-black/30 p-3 font-mono text-xs text-emerald-100" key={index}><code>{block.text}</code></pre>;
    }
    if (block.type === "ul" || block.type === "ol") {
      const ListTag = block.type;
      return <ListTag className={`space-y-1.5 pl-5 ${block.type === "ol" ? "list-decimal" : "list-disc"}`} key={index}>
        {block.items.map((item, itemIndex) => <li className="pl-1 marker:text-emerald-400" key={itemIndex}>{renderInline(item, `list-${index}-${itemIndex}`)}</li>)}
      </ListTag>;
    }
    return <p key={index}>{block.lines.map((line, lineIndex) => <Fragment key={lineIndex}>{lineIndex > 0 && <br />}{renderInline(line, `paragraph-${index}-${lineIndex}`)}</Fragment>)}</p>;
  })}</div>;
}
