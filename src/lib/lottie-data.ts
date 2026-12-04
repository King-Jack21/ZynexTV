/**
 * Inline Lottie animation used in the Features section.
 * A hard-bordered yellow blob bouncing up and down on a black baseline.
 * Replaces an external JSON download so the app works fully offline.
 */
export const featureLottie: unknown = {
  v: "5.7.4",
  fr: 30,
  ip: 0,
  op: 60,
  w: 240,
  h: 200,
  nm: "bouncing-cam",
  layers: [
    {
      id: 1,
      ty: 4,
      nm: "blob",
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: 0 },
        p: {
          a: 1,
          k: [
            [120, 150, 0],
            [120, 70, 0],
            [120, 150, 0],
          ],
          i: [
            [0.4, 0.4],
            [0.4, 0.4],
            [0.4, 0.4],
          ],
          o: [
            [0.4, 0.4],
            [0.4, 0.4],
            [0.4, 0.4],
          ],
          t: [0, 30, 60],
        },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      shapes: [
        {
          ty: "gr",
          it: [
            { ty: "el", p: { a: 0, k: [0, 0] }, s: { a: 0, k: [70, 70] } },
            { ty: "fl", c: { a: 0, k: [1, 0.87, 0, 1] }, o: { a: 0, k: 100 } },
            { ty: "st", c: { a: 0, k: [0, 0, 0, 1] }, o: { a: 0, k: 100 }, w: { a: 0, k: 5 } },
          ],
        },
      ],
      ip: 0,
      op: 60,
      st: 0,
      bm: 0,
    },
    {
      id: 2,
      ty: 4,
      nm: "baseline",
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [120, 180, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      shapes: [
        {
          ty: "gr",
          it: [
            {
              ty: "rc",
              p: { a: 0, k: [0, 0] },
              s: { a: 0, k: [200, 10] },
              r: { a: 0, k: 2 },
            },
            { ty: "fl", c: { a: 0, k: [0, 0.9, 1, 1] }, o: { a: 0, k: 100 } },
            { ty: "st", c: { a: 0, k: [0, 0, 0, 1] }, o: { a: 0, k: 100 }, w: { a: 0, k: 4 } },
          ],
        },
      ],
      ip: 0,
      op: 60,
      st: 0,
      bm: 0,
    },
  ],
};
      
