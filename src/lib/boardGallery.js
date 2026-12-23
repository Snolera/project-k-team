// Abaixo de 1024px, as colunas viram uma galeria que desliza para o lado. O mesmo limite
// está nas @media de Board, Column, AddCardButton e loading.
const GALLERY_QUERY = "(max-width: 1023.98px)";

export const isGallery = () => window.matchMedia?.(GALLERY_QUERY).matches ?? false;
