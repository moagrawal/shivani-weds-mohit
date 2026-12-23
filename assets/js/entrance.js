'use strict';

/* The cover's entrance, in two beats.
 *   scene   — plays while the temple doors swing: the landscape settles into place behind them
 *             (small moves only; the doorway is already showing it).
 *   arrival — plays once the camera is through the doorway: the flower arch and bells come down,
 *             and the names are written (the letters themselves are CSS, see layout.css).
 * from: where a layer starts (x/y in design pixels, scale, opacity); it always ends at rest. */
const entranceSettings = {
  "sun":        {group: "scene",   from: {y: 46, scale: 0.9, opacity: 0},   duration: 3.6, delay: 0.15, bounce: 0},
  "mountain":   {group: "scene",   from: {y: 22, scale: 1.045},             duration: 3.4, delay: 0,    bounce: 0},
  "cloud":      {group: "scene",   from: {x: -34, scale: 1.05, opacity: 0.35}, duration: 4.2, delay: 0,  bounce: 0},
  "temple":     {group: "scene",   from: {y: 26},                           duration: 3.2, delay: 0,    bounce: 0},
  "flag":       {group: "scene",   from: {y: 26},                           duration: 3.2, delay: 0,    bounce: 0},
  "flag-rod":   {group: "scene",   from: {y: 26},                           duration: 3.2, delay: 0,    bounce: 0},
  "bell-frame": {group: "arrival", from: {y: -96, opacity: 0},              duration: 1.9, delay: 0,    bounce: 0.2},
  "bell-3":     {group: "arrival", from: {y: -70, opacity: 0},              duration: 1.7, delay: 0.22, bounce: 0.2},
  "bell-2":     {group: "arrival", from: {y: -70, opacity: 0},              duration: 1.7, delay: 0.3,  bounce: 0.2},
  "bell-1":     {group: "arrival", from: {y: -70, opacity: 0},              duration: 1.7, delay: 0.36, bounce: 0.2},
  "bell-4":     {group: "arrival", from: {y: -70, opacity: 0},              duration: 1.7, delay: 0.28, bounce: 0.2}
};

// Normalized spring displacement at one-percent intervals in the reference timeline.
const springSamples = {
  "0": [0, 0.004009, 0.01509, 0.031965, 0.053525, 0.078812, 0.107001, 0.137383, 0.169353, 0.202394, 0.236069, 0.270008, 0.303902, 0.337497, 0.370581, 0.402982, 0.434564, 0.465219, 0.494866, 0.523443, 0.550908, 0.577236, 0.602413, 0.626438, 0.649318, 0.671068, 0.691709, 0.711267, 0.729774, 0.747263, 0.763768, 0.779329, 0.793982, 0.807766, 0.820722, 0.832888, 0.844303, 0.855004, 0.865028, 0.874412, 0.883191, 0.891398, 0.899066, 0.906227, 0.912909, 0.919142, 0.924953, 0.930368, 0.935412, 0.940107, 0.944477, 0.948542, 0.952322, 0.955835, 0.959099, 0.962132, 0.964947, 0.967561, 0.969986, 0.972235, 0.974322, 0.976256, 0.978049, 0.97971, 0.981249, 0.982674, 0.983994, 0.985216, 0.986347, 0.987393, 0.988361, 0.989256, 0.990084, 0.990849, 0.991557, 0.992211, 0.992815, 0.993373, 0.993889, 0.994365, 0.994805, 0.995211, 0.995586, 0.995932, 0.996251, 0.996546, 0.996818, 0.997068, 0.9973, 0.997513, 0.997709, 0.997891, 0.998058, 0.998212, 0.998354, 0.998485, 0.998605, 0.998717, 0.998819, 0.998913, 1],
  "0.2": [0, 0.003855, 0.014694, 0.031499, 0.053344, 0.079388, 0.108874, 0.141118, 0.175506, 0.211494, 0.248595, 0.286381, 0.324475, 0.36255, 0.400322, 0.437546, 0.474016, 0.509558, 0.544029, 0.577313, 0.609318, 0.639975, 0.669235, 0.697062, 0.723441, 0.748367, 0.771846, 0.793897, 0.814544, 0.833819, 0.851763, 0.868417, 0.88383, 0.898052, 0.911136, 0.923134, 0.934104, 0.944099, 0.953175, 0.961388, 0.96879, 0.975436, 0.981375, 0.986659, 0.991335, 0.995449, 0.999047, 1.002169, 1.004856, 1.007147, 1.009077, 1.01068, 1.011987, 1.013029, 1.013834, 1.014426, 1.01483, 1.015069, 1.015162, 1.015128, 1.014985, 1.014749, 1.014433, 1.01405, 1.013613, 1.013133, 1.012617, 1.012076, 1.011517, 1.010945, 1.010368, 1.00979, 1.009216, 1.00865, 1.008094, 1.007552, 1.007025, 1.006517, 1.006027, 1.005558, 1.005109, 1.004683, 1.004278, 1.003895, 1.003534, 1.003195, 1.002878, 1.002581, 1.002305, 1.002048, 1.00181, 1.001591, 1.001389, 1.001203, 1.001034, 1.000879, 1.000738, 1.000611, 1.000496, 1.000393, 1],
};

