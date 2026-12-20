/**
 * Birth-moment input for 命理 apps: wheels for phones, typed fields for desktops, and the controls they
 * are built from. The calendar is the host's (`BirthFormCalendar`, from `@iching/core/calendar`).
 */
export {
	type BirthForm,
	type BirthFormCalendar,
	birthInputOf,
	type Gender,
	monthKey,
	monthsFor,
	normalizeForm,
	pad2,
	parseMoment,
	START_FORM,
	selectedMonth,
	YEAR_RANGE,
} from "./birth-form";
export { DesktopBirthForm, type DesktopBirthFormProps } from "./DesktopBirthForm";
export { ChoicePair, NumberColumn, SwitchRow } from "./Fields";
export { MobileBirthForm, type MobileBirthFormProps } from "./MobileBirthForm";
export { Wheel, type WheelItem } from "./Wheel";
