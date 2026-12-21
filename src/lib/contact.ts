import { contact } from '../data/contact';

interface ContactMessage {
  name: string;
  email: string;
  phone: string;
  message: string;
}

export function buildContactWhatsApp({ name, email, phone, message }: ContactMessage): string {
  const text = `Hola, Acetato Creativo.\n\nNombre: ${name.trim()}\nCorreo: ${email.trim()}\nTeléfono: ${phone.trim() || 'No indicado'}\n\n${message}`;
  return `${contact.whatsapp}?text=${encodeURIComponent(text)}`;
}
