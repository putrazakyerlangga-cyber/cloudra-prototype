export const minimumTopUp = 10_000;
export const maximumTopUp = 10_000_000;

export function isValidTopUp(amount: number | undefined): amount is number {
	return amount !== undefined && Number.isInteger(amount) && amount >= minimumTopUp && amount <= maximumTopUp;
}
