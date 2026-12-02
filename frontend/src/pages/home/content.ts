import { icons } from '../../components/iconPaths'

// Contenido del home de "Lenguajes de Programación". Más adelante parte de esto podrá
// editarlo el profesor desde su panel.

export const INFO_ITEMS = [
  { icon: icons.code, label: 'Paradigmas', value: 'Imperativo, funcional, lógico' },
  { icon: icons.clipboard, label: 'Evaluaciones', value: 'Teoría y práctica en línea' },
  { icon: icons.bolt, label: 'Resultados', value: 'Calificación al instante' },
]

export const ABOUT_FEATURES = [
  {
    icon: icons.layers,
    title: 'Paradigmas de programación',
    text: 'Imperativo, orientado a objetos, funcional y lógico.',
  },
  {
    icon: icons.book,
    title: 'Sintaxis y semántica',
    text: 'Gramáticas, BNF y el significado de cada programa.',
  },
  {
    icon: icons.code,
    title: 'Compiladores e intérpretes',
    text: 'Cómo el código fuente llega a ejecutarse.',
  },
]

export const UNITS = [
  {
    tag: 'Unidad 1',
    title: 'Evolución de los lenguajes',
    description: 'De Fortran y Lisp a Rust: criterios para evaluar y comparar lenguajes.',
    image: '/images/unidad-1.jpg',
    topics: 4,
    evaluations: 1,
    weeks: 3,
  },
  {
    tag: 'Unidad 2',
    title: 'Sintaxis y semántica',
    description: 'Gramáticas libres de contexto, BNF, árboles de derivación y ambigüedad.',
    image: '/images/unidad-2.jpg',
    topics: 5,
    evaluations: 2,
    weeks: 4,
  },
  {
    tag: 'Unidad 3',
    title: 'Nombres, tipos y alcance',
    description: 'Ligaduras, tiempo de vida, sistemas de tipos y alcance estático vs. dinámico.',
    image: '/images/unidad-3.jpg',
    topics: 4,
    evaluations: 2,
    weeks: 3,
  },
  {
    tag: 'Unidad 4',
    title: 'Paradigmas de programación',
    description: 'Programación imperativa, orientada a objetos, funcional y lógica en la práctica.',
    image: '/images/unidad-4.jpg',
    topics: 5,
    evaluations: 2,
    weeks: 4,
  },
  {
    tag: 'Unidad 5',
    title: 'Compiladores e intérpretes',
    description: 'Análisis léxico y sintáctico, código intermedio y máquinas virtuales.',
    image: '/images/about.jpg',
    topics: 3,
    evaluations: 1,
    weeks: 3,
  },
]

// Tarjetas de la pila animada (GSAP). `color` son clases de fondo y texto con los
// colores de la paleta, así las tarjetas siguen a la paleta que aplica el profesor.
export const STACK_CARDS: { name: string; paradigm: string; year: number; color: string }[] = [
  { name: 'Python', paradigm: 'Multiparadigma', year: 1991, color: 'bg-highlight text-on-highlight' },
  { name: 'Haskell', paradigm: 'Funcional', year: 1990, color: 'bg-secondary text-on-secondary' },
  { name: 'Java', paradigm: 'Orientado a objetos', year: 1995, color: 'bg-primary text-on-primary' },
  { name: 'Prolog', paradigm: 'Lógico', year: 1972, color: 'bg-accent text-on-accent' },
  { name: 'C', paradigm: 'Imperativo', year: 1972, color: 'bg-surface text-text' },
  { name: 'Lisp', paradigm: 'Funcional', year: 1958, color: 'bg-inverse text-on-inverse' },
]
