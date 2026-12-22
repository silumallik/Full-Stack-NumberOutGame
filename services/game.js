export function calculatePayout(betAmount, selectedNumbers, generatedNumber) {
  if (!Number.isInteger(betAmount) || betAmount < 1 || !Array.isArray(selectedNumbers) || selectedNumbers.length !== 3
    || selectedNumbers.some((number) => !Number.isInteger(number) || number < 0 || number > 9)
    || new Set(selectedNumbers).size !== 3 || !Number.isInteger(generatedNumber) || generatedNumber < 0 || generatedNumber > 9) {
    throw new Error("Invalid player selection");
  }
  const index = selectedNumbers.indexOf(generatedNumber);
  const multipliers = [4, 2, 1];
  const payoutMultiplier = index < 0 ? 0 : multipliers[index];
  const payoutAmount = betAmount * payoutMultiplier;
  return {
    matchedPosition: index < 0 ? null : index + 1,
    payoutMultiplier,
    payoutAmount,
    netProfit: payoutAmount - betAmount,
    resultStatus: index < 0 ? "LOSS" : payoutAmount === betAmount ? "BREAK_EVEN" : "WIN",
  };
}
