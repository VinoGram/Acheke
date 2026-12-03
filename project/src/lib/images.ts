/**
 * Drop your images into /public/images/ then update the paths here.
 * Set a value to null to hide that slot entirely.
 */
const images = {
  /** Full-width hero background — recommended 1600×900px or wider */
  hero: null as string | null,

  /**
   * Food images for the 3D GSAP scene — up to 7.
   * Slots set to null are skipped.
   */
  food: [
    '/images/food1.png',
    '/images/food2.png',
    '/images/food3.png',
    '/images/food4.png',
    '/images/food5.png',
    '/images/food6.png',
    '/images/food7.png',
  ] as (string | null)[],
};

export default images;
