import { Disclosure } from '@/components/charts';
import { DEFINITIONS } from '@/lib/definitions';
import { C } from '@/lib/theme';

/** The dashboard's figures in words, from the one list in lib/definitions.ts. */
export function Definitions() {
  return (
    <Disclosure summary="What each figure means">
      <ul className="space-y-2">
        {DEFINITIONS.map((d) => (
          <li key={d.term}>
            <span style={{ color: C.text, fontWeight: 600 }}>{d.term}.</span> {d.means}
          </li>
        ))}
      </ul>
    </Disclosure>
  );
}
