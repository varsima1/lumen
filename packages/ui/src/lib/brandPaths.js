/**
 * Vector geometry of the Lumen logo, measured from the supplied Logo.jpg on a 1200x1200 grid.
 * `stroke` letters are drawn with a 37-unit stroke, everything else is filled.
 */
export const BRAND_PATHS = {
  markRed: 'M622 185 428 345 310 765 500 602 585 310 435 575Z',
  markInk: 'M515 622H892L742 782H492L750 682 325 782Z',
  letterLStem: 'M185 848H222V905L187 990Z',
  letterLFoot: 'M228 987H308V1018H190Z',
  letterLRed: 'M222 918V975L188 1008Z',
  strokes: [
    'M347 888V953A48 47 0 0 0 443 953M443 888V1018',
    'M506 888V1018M506 950A45 44 0 0 1 596 950V1018M596 950A45 44 0 0 1 686 950V1018',
    'M746 954H844A49 49 0 1 0 829 989',
    'M904 888V1018M904 953A48 47 0 0 1 1000 953V1018',
  ],
};
