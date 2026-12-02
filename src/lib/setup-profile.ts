export const profileLimits = {
	firstName: 40,
	lastName: 39,
	taxNumber: 32,
	phone: 32,
	province: 2,
	city: 5,
	district: 8,
	address: 500
};

export type SetupProfile = Record<keyof typeof profileLimits, string>;
export type RegionGroups = Record<string, readonly (readonly string[])[]>;
