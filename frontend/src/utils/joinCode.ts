/** A team join code as typed or pasted ("37vr j52", "37VR-J52"): letters and digits only, upper case, 7 at most. */
export const cleanJoinCode = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7)
