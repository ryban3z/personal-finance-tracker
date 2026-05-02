import { useState } from 'react';
import Chevron from '../components/Chevron';
import SnapshotEntry from '../components/tools/SnapshotEntry';
import AccountsForm from '../components/tools/AccountsForm';
import ProfileForm from '../components/tools/ProfileForm';

function Section({ title, subtitle, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="mb-6 rounded-lg border border-rule bg-surface-1 overflow-hidden shadow-sm">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-5 py-4 hover:bg-surface-2/50 transition-colors"
      >
        <div className="flex-1 text-left">
          <h2 className="text-sm font-medium text-ink-1">{title}</h2>
          {subtitle && <p className="text-xs text-ink-3 mt-0.5">{subtitle}</p>}
        </div>
        <Chevron open={open} />
      </button>
      {open && <div className="border-t border-rule px-5 py-5 animate-fade-in">{children}</div>}
    </div>
  );
}

export default function Tools({ data, onChange }) {
  const { profile, accounts, categories, dates } = data;

  return (
    <main className="mx-auto max-w-[900px] px-6 py-12">
      <h1 className="font-serif text-3xl text-ink-1 mb-8">Tools</h1>

      <Section title="Monthly snapshot entry" subtitle="Record this month's balance for each account." defaultOpen>
        <SnapshotEntry accounts={accounts} categories={categories} dates={dates} onSaved={onChange} />
      </Section>

      <Section title="Accounts" subtitle="Add, rename, or remove accounts.">
        <AccountsForm accounts={accounts} categories={categories} onSaved={onChange} />
      </Section>

      <Section title="Profile & currency" subtitle="Your name, home currency, and FX-quoted currencies.">
        <ProfileForm profile={profile} onSaved={onChange} />
      </Section>
    </main>
  );
}
