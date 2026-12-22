// Each bit identifies one location. The order of the notes is up to the player.
export function createWindSong() {
  let notes = 0, complete = false;
  return {
    get count() { return (notes & 1) + ((notes >> 1) & 1) + ((notes >> 2) & 1); },
    get complete() { return complete; },
    has(i) { return (notes & (1 << i)) !== 0; },
    collect(i) {
      if (!Number.isInteger(i) || i < 0 || i >= 3 || this.has(i)) return false;
      notes |= 1 << i;
      return true;
    },
    perform() {
      if (notes !== 7 || complete) return false;
      complete = true;
      return true;
    },
    snapshot() { return { windNotes: notes, windSong: complete }; },
    restore({glider, windBell, windNotes, windSong}) {
      notes = glider === true && Number.isInteger(windNotes) && windNotes >= 0 && windNotes <= 7 ? windNotes : 0;
      complete = notes === 7 && windBell === true && windSong === true;
    },
  };
}
