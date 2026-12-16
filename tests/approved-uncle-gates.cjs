// Apply only the approved threshold changes to historical script fixtures.
module.exports = function approvedUncleGates(arc) {
  const thresholds = [0, 4, 8, 12, 16, 24, 34, 44, 54, 64, 80];
  for (const event of arc) event.mNeed = thresholds[event.step - 1];
};
