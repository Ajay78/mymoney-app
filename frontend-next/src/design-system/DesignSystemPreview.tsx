import { useState } from "react";
import { Badge, Button, Card, Dialog, EmptyState, ErrorState, LoadingState, NavItem, TextField } from "./components";
import "./preview.css";

export default function DesignSystemPreview() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  return (
    <main className="ds-preview" data-theme={theme}>
      <header className="ds-preview__header">
        <div><p className="ds-preview__eyebrow">MY MONEY NEXT · FM-01C</p><h1>Design system</h1><p>Reusable foundations for a clear, calm financial workspace.</p></div>
        <Button variant="secondary" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>Switch to {theme === "light" ? "dark" : "light"} theme</Button>
      </header>

      <nav className="ds-preview__nav" aria-label="Design system sections">
        <NavItem label="Colour" href="#ds-colours" active icon="◈" />
        <NavItem label="Actions" href="#ds-actions" icon="↗" />
        <NavItem label="Forms" href="#ds-forms" icon="▤" />
        <NavItem label="Feedback" href="#ds-feedback" icon="○" />
        <NavItem label="Dialog" href="#ds-dialog" icon="▢" />
        <NavItem label="Future module" href="#ds-future" disabled />
      </nav>

      <section className="ds-preview__section" id="ds-colours">
        <h2>Colour and status</h2>
        <div className="ds-preview__badges"><Badge>Neutral</Badge><Badge tone="positive">Positive</Badge><Badge tone="warning">Attention</Badge><Badge tone="danger">Error</Badge><Badge tone="info">Information</Badge></div>
      </section>

      <section className="ds-preview__section" id="ds-actions">
        <h2>Actions</h2>
        <div className="ds-preview__actions">
          <Button>Primary action</Button><Button variant="secondary">Secondary</Button><Button variant="ghost">Quiet action</Button><Button variant="danger">Destructive</Button>
        </div>
        <div className="ds-preview__actions"><Button size="sm">Small</Button><Button size="md">Medium</Button><Button size="lg">Large</Button><Button disabled>Disabled</Button></div>
      </section>

      <section className="ds-preview__grid" id="ds-forms">
        <Card title="Account overview" description="A consistent container for financial information.">
          <div className="ds-preview__metric"><span>Available balance</span><strong>₹1,24,500</strong><Badge tone="positive">Healthy</Badge></div>
        </Card>
        <Card title="Form controls" description="Labels, hints and errors stay connected.">
          <TextField id="sample-amount" label="Amount" placeholder="₹ Enter amount" hint="Use rupees; decimals are optional." />
          <div className="ds-preview__spacer"><TextField id="sample-invalid" label="Account name" defaultValue=" " error="Please enter an account name." /></div>
        </Card>
      </section>

      <section className="ds-preview__section" id="ds-feedback">
        <h2>Feedback states</h2>
        <div className="ds-preview__grid ds-preview__grid--states">
          <Card title="Empty"><EmptyState title="No transactions yet" description="Your activity will appear here after you add a transaction." action={<Button size="sm">Add transaction</Button>} /></Card>
          <Card title="Loading"><div className="ds-preview__state-pad"><LoadingState label="Loading transactions…" /></div></Card>
          <Card title="Error"><ErrorState title="Could not load accounts" description="Check your connection and try again." action={<Button size="sm" variant="secondary">Try again</Button>} /></Card>
        </div>
      </section>

      <section className="ds-preview__section" id="ds-dialog">
        <h2>Dialog</h2>
        <Button onClick={() => setDialogOpen(true)}>Open dialog preview</Button>
        <Dialog open={dialogOpen} title="Confirm transfer" description="This is a visual preview only. No money will move." onClose={() => setDialogOpen(false)}>
          <p className="ds-preview__dialog-copy">A dialog keeps the task focused and makes the next action clear.</p>
          <div className="ds-preview__actions"><Button variant="secondary" onClick={() => setDialogOpen(false)}>Cancel</Button><Button onClick={() => setDialogOpen(false)}>Got it</Button></div>
        </Dialog>
      </section>

      <footer className="ds-preview__footer">Mock-only component catalogue · No accounts connected · No data is saved</footer>
    </main>
  );
}
