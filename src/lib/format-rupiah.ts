const rupiahNumber = new Intl.NumberFormat('id-ID');

export function formatRupiah(amount: number, separator = '') {
	return `Rp${separator}${rupiahNumber.format(amount)}`;
}
