import { useParams } from 'react-router';
import { Empty, Header, Page } from '../components/ui';
import { LEGAL } from '../data/legal';

export default function Legal() {
  const { doc = '' } = useParams();
  const d = LEGAL[doc];
  if (!d) return (<><Header title="Not found" back /><Page><Empty title="Document not found" /></Page></>);
  return (
    <>
      <Header title={d.title} back />
      <Page>
        <article className="space-y-3 text-[15px] leading-relaxed">
          {d.body.trim().split('\n\n').map((block, i) => {
            if (block.startsWith('## ')) return <h2 key={i} className="pt-2 text-lg font-bold">{block.slice(3)}</h2>;
            const lines = block.split('\n');
            if (lines.every((l) => /^(- |\d+\. )/.test(l))) return <ul key={i} className="list-disc space-y-1 pl-5">{lines.map((l, j) => <li key={j}>{l.replace(/^(- |\d+\. )/, '')}</li>)}</ul>;
            return <p key={i} className={block.startsWith('DRAFT') ? 'rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm' : ''}>{block}</p>;
          })}
        </article>
      </Page>
    </>
  );
}
