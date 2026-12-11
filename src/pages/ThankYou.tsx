import { Link } from "react-router";
import { useSite } from "@/lib/api";
import { Card, Html, PageTitle } from "@/components/ui";

export default function ThankYou() {
  const site = useSite().data;
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle eyebrow="Payment received" sub="Your payment went through. Enjoy the game!">Thank you!</PageTitle>
      <Card className="border-t-4 border-t-navy">
        <h2 className="mb-3 text-2xl">What happens next</h2>
        {site?.delivery_html ? (
          <Html html={site.delivery_html} />
        ) : (
          <p>We'll email you at your PayPal address and transfer the tickets to you before the game.</p>
        )}
        {site?.contact_email && (
          <p className="mt-4">
            Questions? Email us at <a href={`mailto:${site.contact_email}`}>{site.contact_email}</a>.
          </p>
        )}
      </Card>
      <p className="mt-6">
        <Link to="/tickets">← Back to all games</Link>
      </p>
    </div>
  );
}
