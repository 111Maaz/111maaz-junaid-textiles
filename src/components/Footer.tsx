import { Link } from 'wouter';
import { useAuth } from '@/hooks/useAuth';
import { getGeneralEnquiryMessage, getWhatsAppUrl } from '@/lib/whatsapp';

export function Footer() {
  const { isAdmin, loading } = useAuth();
  const ownerHref = !loading && isAdmin ? '/admin' : '/admin/login';
  const ownerLabel = !loading && isAdmin ? 'Admin Dashboard' : 'Owner Login';

  return (
    <footer className="bg-footer pt-20 md:pt-32 pb-10 md:pb-12 px-6 md:px-12 border-t border-gold/30">
      <div className="container mx-auto">
        <div id="footer" className="grid grid-cols-1 lg:grid-cols-2 gap-10 md:gap-12 lg:gap-24 items-center mb-12 md:mb-24">
          <div className="w-full h-[300px] md:h-[400px] border border-border/50 bg-muted/20 relative">
            <iframe 
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2562.7223021571726!2d78.47458644932506!3d17.364776378038737!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bcb9917a8026725%3A0x75ca1a7f4bed64be!2sJunaid%20Textiles!5e1!3m2!1sen!2sin!4v1786652359159!5m2!1sen!2sin"
              width="100%" 
              height="100%" 
              style={{ border: 0 }} 
              allowFullScreen={false} 
              loading="lazy" 
              referrerPolicy="no-referrer-when-downgrade"
              className="absolute inset-0"
              title="Junaid Textiles Location"
            ></iframe>
          </div>

          <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
            <h2 className="font-serif text-2xl sm:text-4xl md:text-5xl lg:text-6xl tracking-[0.08em] sm:tracking-[0.15em] lg:tracking-[0.2em] uppercase mb-8 break-words text-center lg:text-left">
              Junaid Textiles
            </h2>
            <div className="w-[1px] h-12 lg:w-16 lg:h-[1px] bg-gold/50 mb-8"></div>
            <p className="font-sans text-sm tracking-widest uppercase text-muted-foreground mb-2">
              Our Store
            </p>
            <p className="font-serif text-xl italic text-foreground max-w-md">
              18-12-418/D/78/4, Shahran Market, Pathar Gatti North, Shahran Market, Pathar Gatti, Hyderabad, Telangana 500058
            </p>
            <p className="font-sans mt-4 text-sm tracking-widest text-muted-foreground flex flex-col gap-2">
              <span>+918978678653</span>
            </p>
            <div className="mt-8 font-sans text-sm tracking-widest text-foreground/80 uppercase border border-border/50 px-6 py-4 rounded-sm">
              <span className="text-gold font-semibold mr-2">Hours:</span> Open Daily, 11:00 AM - 11:00 PM
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-8 md:gap-12 border-t border-border pt-8 md:pt-12">
          <div className="col-span-2 md:col-span-1 flex flex-col items-center md:items-start gap-3 md:gap-4 text-center md:text-left">
            <span className="text-xs tracking-widest uppercase font-semibold text-foreground/80 mb-1 md:mb-2">Explore</span>
            <a href="#about-us" className="text-sm text-muted-foreground hover:text-gold transition-colors">About Us</a>
            <a href="#collections" className="text-sm text-muted-foreground hover:text-gold transition-colors">Collections</a>
            <a href="#why-Junaid-textiles" className="text-sm text-muted-foreground hover:text-gold transition-colors">Why Junaid Textiles</a>
          </div>

          <div className="flex flex-col items-center md:items-start gap-3 md:gap-4 text-center md:text-left">
            <span className="text-xs tracking-widest uppercase font-semibold text-foreground/80 mb-1 md:mb-2">Experience</span>
            <a href="#visit-us" className="text-sm text-muted-foreground hover:text-gold transition-colors">Visit Us</a>
            <Link href="/custom-orders" className="text-sm text-muted-foreground hover:text-gold transition-colors">Custom Orders</Link>
            {/* <Link href="/privacy" className="text-sm text-muted-foreground hover:text-gold transition-colors">Privacy Policy</Link> */}
          </div>

          <div className="flex flex-col items-center md:items-start gap-3 md:gap-4 text-center md:text-left">
            <span className="text-xs tracking-widest uppercase font-semibold text-foreground/80 mb-1 md:mb-2">Connect</span>
            <a href="https://www.instagram.com/junaidtextiles_8978678653?igsh=N3E3MHdvMHl6d3cy&igsi=N3E3MHdvMHl6d3cy" target="_blank" rel="noopener noreferrer" className="text-sm text-muted-foreground hover:text-gold transition-colors flex flex-col items-center gap-1.5 md:flex-row md:items-center md:gap-2">
              Instagram <span className="text-[10px] tracking-wider uppercase bg-foreground/10 px-2 py-0.5 rounded text-foreground/60 whitespace-nowrap">237K followers</span>
            </a>
            <a href="https://youtube.com/@junaidtextiles?si=nuAZojaaFvMWn8D4" target="_blank" rel="noopener noreferrer" className="text-sm text-muted-foreground hover:text-gold transition-colors flex flex-col items-center gap-1.5 md:flex-row md:items-center md:gap-2">
              YouTube <span className="text-[10px] tracking-wider uppercase bg-foreground/10 px-2 py-0.5 rounded text-foreground/60 whitespace-nowrap">700+ subscribers</span>
            </a>
            <a href={getWhatsAppUrl(getGeneralEnquiryMessage())} target="_blank" rel="noopener noreferrer" className="text-sm text-muted-foreground hover:text-gold transition-colors">
              WhatsApp
            </a>
          </div>
        </div>

        <div className="mt-12 md:mt-24 text-center space-y-3 pr-16 sm:pr-0">
          <p className="text-xs tracking-widest text-muted-foreground uppercase">
            &copy; 2026 Junaid Textiles. ALL RIGHTS RESERVED.
          </p>
          <Link
            href={ownerHref}
            className="inline-block text-[10px] tracking-widest uppercase text-muted-foreground/40 hover:text-muted-foreground transition-colors"
          >
            {ownerLabel}
          </Link>
        </div>
      </div>
    </footer>
  );
}
