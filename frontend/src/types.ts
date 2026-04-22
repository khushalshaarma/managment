export interface Subject {
  _id: string;
  name: string;
  hoursPerWeek: number;
}

export interface Faculty {
  _id: string;
  name: string;
  subjects: string[] | Subject[];
  maxHours: number;
}

export interface TimetableEntry {
  _id?: string;
  day: string;
  time: string;
  subject: Subject | string;
  faculty: Faculty | string;
  slotIndex?: number;
}
