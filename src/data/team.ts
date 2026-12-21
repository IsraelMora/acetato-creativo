export interface TeamMember {
  name: string;
  role: string;
  color: string;
  image?: string;
  featured?: boolean;
}

export const team: TeamMember[] = [
  { name: 'Richard Parisca', role: 'Diseñador Web', color: '#009ee2' },
  { name: 'Alexandra Gómez', role: 'Community Manager', color: '#ffec00' },
  {
    name: 'Dorian Cardozo',
    role: 'Director General',
    color: '#00afab',
    image: 'dorian',
    featured: true,
  },
  { name: 'Daniela Torres', role: 'Directora de Arte', color: '#e5007e' },
  { name: 'Neytan Solano', role: 'Diseñador Gráfico', color: '#191919' },
];
