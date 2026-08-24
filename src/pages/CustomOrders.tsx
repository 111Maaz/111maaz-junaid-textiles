import { CatalogueHeader } from '@/components/catalogue/CatalogueHeader';
import { getCustomOrderMessage, getWhatsAppUrl } from '@/lib/whatsapp';

export default function CustomOrders() {
  const whatsappUrl = getWhatsAppUrl(getCustomOrderMessage());

  return (
    <main className="min-h-screen pt-24 sm:pt-28 pb-16 sm:pb-20 px-4 sm:px-6 md:px-12 overflow-x-hidden">
      <div className="max-w-3xl mx-auto w-full">
        <CatalogueHeader
          title="Custom Orders"
          description="Need something made just for you? We specialise in custom tailoring for weddings, formal events, and everyday wear."
        />

        <div className="space-y-8 text-muted-foreground leading-relaxed">
          <p>
            At Junaid Textiles, we understand that the perfect outfit often requires a personal touch.
            Whether you need a bespoke sherwani for your wedding, a tailored suit for a special occasion,
            or a custom kurta pajama set, our experienced team is here to help.
          </p>

          <div className="border border-border p-6 md:p-8 space-y-4">
            <h2 className="font-serif text-xl text-foreground">We can help with:</h2>
            <ul className="space-y-3 text-sm">
              {[
                'Custom tailoring to your measurements',
                'Wedding outfits — Dulha & Baraati',
                'Fabric selection and consultation',
                'Fit adjustments and alterations',
                'Special occasion and festive wear',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="w-1.5 h-1.5 rotate-45 bg-gold mt-2 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p>
            Visit our store in Shahran Market, Pathar Gatti, or reach out on WhatsApp to discuss your requirements.
            Our staff will guide you through fabric choices, styling, and measurements.
          </p>

          <div className="pt-4">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-[#25D366] text-white px-8 py-4 text-xs tracking-widest uppercase hover:opacity-90 transition-opacity"
            >
              Enquire on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
