// Replace only the retired gate fields in historical prose fixtures.
module.exports = function approvedUncleScores(arc) {
  const scores = [0, 5, 12, 20, 10, 30, 42, 55, 70, 90, 100];
  for (const [index, {step,mNeed,mGain,mCap,...prose}] of arc.entries()) {
    arc[index] = {step, affinity:scores[step-1], ...prose};
  }
};
