import { imageUrl } from '../lib/assets';

export const slides = [
  {
    title: 'Crea, proyecta, resuena',
    description: 'Identidad gráfica de Acetato Creativo y su lema Crea, Proyecta, Resuena.',
  },
  {
    title: 'Agencia creativa',
    description:
      'Acetato Creativo presenta su enfoque de diseño estratégico, comunicación digital e impresión de alto impacto.',
  },
  {
    title: 'Misión y visión',
    description:
      'La agencia trabaja para transformar marcas y negocios mediante publicidad física y digital, con diseños de alto impacto.',
  },
  {
    title: 'Nuestros servicios',
    description:
      'Servicios digitales de audiovisual y fotografía, diseño gráfico, marketing digital y branding. Servicios físicos de impresión, rotulación, corpóreos y material P.O.P.',
  },
  {
    title: 'Más de 25 años de experiencia',
    description:
      'Acetato Creativo ofrece exclusividad y calidad profesional. Teléfono 0412 323 8068 y correo acetatocreativo612@gmail.com.',
  },
].map((slide, index) => ({ ...slide, src: imageUrl(`presentation-${index + 1}.webp`) }));
