// Small pieces shared by the app page and the window under the page title.
import React from 'react';
import { Box, Button, Inline, Lozenge, Pressable, SectionMessage, Stack, Text, xcss } from '@forge/react';
import { stateText } from '../types';
import type { Detail, Letter, PageState } from '../types';

export const card = xcss({
  padding: 'space.200',
  borderColor: 'color.border',
  borderWidth: 'border.width',
  borderStyle: 'solid',
  borderRadius: 'radius.medium',
});

export const sunken = xcss({
  padding: 'space.200',
  backgroundColor: 'elevation.surface.sunken',
  borderRadius: 'radius.medium',
});

export const waitBox = xcss({ paddingBlock: 'space.600' });
export const page = xcss({ width: '100%', maxWidth: '1200px', paddingBlock: 'space.200' });

export const verb: Record<Letter, string> = { C: 'Creates', R: 'Reads', U: 'Updates', D: 'Deletes' };

// Where a change came from (research: MDPI 2024, Smartsheet 2024, aqua 2026).
export const sources = [
  { label: 'Client or Business Request', value: 'client' },
  { label: 'Missed in Requirements', value: 'missed' },
  { label: 'Found in Testing', value: 'testing' },
  { label: 'Regulation or Policy', value: 'regulation' },
  { label: 'Market or Priority Change', value: 'market' },
  { label: 'Technical Constraint', value: 'technical' },
];
export type Source = (typeof sources)[number] | null;

export function Muted({ children }: { children: string }) {
  return <Text color="color.text.subtle" size="small">{children}</Text>;
}

// Marks what the AI wrote or read ("Written by the AI", "Learned by the AI", "The AI's Guess").
export function AiTag({ children }: { children: string }) {
  return <Lozenge appearance="discovery">{children}</Lozenge>;
}

// A button that looks like a link (UI Kit's Button has no link look): for "just look" actions.
const linkLook = xcss({
  paddingBlock: 'space.075',
  paddingInline: 'space.0',
  textAlign: 'start', // a button centres its words; a link starts at the left, like the text around it
  backgroundColor: 'color.background.neutral.subtle',
  ':hover': { textDecoration: 'underline' },
});
export function LinkButton({ children, onClick }: { children: string; onClick: () => void }) {
  return <Pressable xcss={linkLook} onClick={onClick}><Text color="color.link">{children}</Text></Pressable>;
}

const letterLook ={ C: 'success', R: 'inprogress', U: 'moved', D: 'new' } as const;
export function LetterTag({ letter }: { letter: Letter }) {
  return <Lozenge appearance={letterLook[letter]} isBold>{letter}</Lozenge>;
}

// The letters a function does, or a dash when it does none.
export function Letters({ letters }: { letters: Letter[] }) {
  return letters.length ? <Inline space="space.050">{letters.map((l) => <LetterTag key={l} letter={l} />)}</Inline> : <Muted>—</Muted>;
}

// UI Kit's table leaves empty space under its last row: wrap a table in a Box with this so what follows stays close.
export const tableEnd = xcss({ marginBlockEnd: 'space.negative.300' });

// The button row at the end of every window: right-aligned, primary last.
export function Buttons({ children }: { children: React.ReactNode }) {
  return <Inline space="space.100" alignInline="end">{children}</Inline>;
}

// A window step that is only a message: success, warning, error or info, then Close (and maybe one action).
type Look = 'success' | 'warning' | 'error' | 'information';
export function Notice({ look, title, children, onClose, action }: {
  look: Look;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  action?: { label: string; onClick: () => void; busy?: string };
}) {
  return (
    <Stack space="space.200">
      <SectionMessage appearance={look} title={title}>
        {typeof children === 'string' ? <Text>{children}</Text> : children}
      </SectionMessage>
      <Buttons>
        <Button appearance={action ? 'subtle' : 'primary'} onClick={onClose}>Close</Button>
        {action && (
          <Button appearance="primary" isDisabled={!!action.busy} onClick={action.onClick}>{action.busy ?? action.label}</Button>
        )}
      </Buttons>
    </Stack>
  );
}

const kindLook = { Changed: 'inprogress', Added: 'success', Removed: 'removed' } as const;
// Never squeezed: beside a long field name that wraps, the tag stays whole ("Added", not "Ad…").
const noShrink = xcss({ minWidth: 'max-content' });
export function KindTag({ kind }: { kind: Detail['kind'] }) {
  return <Box xcss={noShrink}><Lozenge appearance={kindLook[kind]}>{kind}</Lozenge></Box>;
}

const stateLook = { writing: 'default', ready: 'success', review: 'moved', held: 'removed', failed: 'removed' } as const;
export function StateTag({ state }: { state: PageState }) {
  return <Lozenge appearance={stateLook[state]}>{stateText[state]}</Lozenge>;
}

// "AI used on this site this month: $1.20 of $3.00": the app page and Is This Doc Ready?
// Dollars as the BA reads them: "$0.14", or "less than $0.01" for the small ones.
export const usd = (n: number) => (n > 0 && n < 0.005 ? 'less than $0.01' : `$${n.toFixed(2)}`);

export const budgetLine = (b: { used: number; cap: number }) => `AI used on this site this month: $${b.used.toFixed(2)} of $${b.cap.toFixed(2)}`;

// The one "AI budget used up" text, everywhere it shows.
export const budgetText =
  "This site has used its AI budget for this month. Until next month the app can't read docs or check edits. Edits are kept and checked later. What the app has learned and the comments already posted still work.";

// The menu inside the app page: groups of items; the chosen item is blue. UI Kit has no side menu for a space page.
const menuItem = xcss({
  width: '100%',
  textAlign: 'start',
  paddingBlock: 'space.075',
  paddingInline: 'space.150',
  borderRadius: 'radius.small',
  backgroundColor: 'color.background.neutral.subtle',
  ':hover': { backgroundColor: 'color.background.neutral.subtle.hovered' },
});
const menuItemOn = xcss({
  width: '100%',
  textAlign: 'start',
  paddingBlock: 'space.075',
  paddingInline: 'space.150',
  borderRadius: 'radius.small',
  backgroundColor: 'color.background.selected',
  ':hover': { backgroundColor: 'color.background.selected.hovered' },
});
const menuGroup = xcss({ paddingInline: 'space.150', paddingBlockEnd: 'space.050' });
export function SideMenu({ groups, selected, onSelect }: {
  groups: { title: string; items: string[] }[];
  selected: string;
  onSelect: (item: string) => void;
}) {
  return (
    <Stack space="space.250">
      {groups.map((g) => (
        <Stack key={g.title} space="space.025">
          <Box xcss={menuGroup}><Text size="small" weight="semibold" color="color.text.subtlest">{g.title}</Text></Box>
          {g.items.map((it) => (
            <Pressable key={it} xcss={it === selected ? menuItemOn : menuItem} onClick={() => onSelect(it)}>
              {it === selected ? <Text weight="medium" color="color.text.selected">{it}</Text> : <Text>{it}</Text>}
            </Pressable>
          ))}
        </Stack>
      ))}
    </Stack>
  );
}
