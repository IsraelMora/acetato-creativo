import { expect, test } from '@playwright/test';
import { buildContactWhatsApp } from '../src/lib/contact';

test('WhatsApp contact preserves Spanish text, punctuation and line breaks', () => {
  const url = new URL(
    buildContactWhatsApp({
      name: ' María Gómez ',
      email: 'maria@example.com',
      phone: '+58 412-3238068',
      message: 'Hola, ¿pueden cotizar diseño & impresión?\nGracias.',
    }),
  );
  expect(url.protocol).toBe('https:');
  expect(url.hostname).toBe('wa.me');
  expect(url.pathname).toBe('/584123238068');
  expect(url.searchParams.get('text')).toBe(
    'Hola, Acetato Creativo.\n\nNombre: María Gómez\nCorreo: maria@example.com\nTeléfono: +58 412-3238068\n\nHola, ¿pueden cotizar diseño & impresión?\nGracias.',
  );
});

test('WhatsApp contact does not require an optional phone number', () => {
  const url = new URL(
    buildContactWhatsApp({
      name: 'Cliente',
      email: 'cliente@example.com',
      phone: ' ',
      message: 'Información',
    }),
  );
  expect(url.searchParams.get('text')).toContain('Teléfono: No indicado');
});
