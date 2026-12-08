// The sample requirement pages Load Sample Data makes. One list: swapping the sample changes this file only (AC-2.6).
// The words are the five Clinic Booking pages Laras accepted on 19 Nov (docs/EXAMPLE-PROJECT.md), copied as they are on the site,
// without the test edits made to them since.
// The "New Jira Space" option in Get Started. Jira keys are capitals, so it can't be a real key.
export const NEW_JIRA = 'new';

// Get Started step 3: the one line to add to a sample doc, and what it shows (docs/EXAMPLE-PROJECT.md §5).
// The other doc uses the same data under another name and isn't linked: the moment the judge should see.
export const SAMPLE_EDIT = {
  doc: 'Register patient',
  line: 'The phone number is required.',
  why: 'patients with no phone number never get their reminder SMS. Mise en Place will find every function that uses the phone number. That includes',
  other: 'Send reminder SMS',
  otherWhy: `, which calls it "patient mobile" and isn't linked to this doc.`,
  changed: 'the phone number is now required.', // step 4: what See the Change should say
  data: 'phone number',
};

export type SamplePage = {
  title: string;
  purpose: string;
  steps: string[];
  fields?: string[][]; // a field table: the first row is the header
  rules: string[];
};

const header = ['Field', 'Type', 'Required', 'Notes'];
const patientFields = [
  header,
  ['Full name', 'Text', 'Yes', ''],
  ['Date of birth', 'Date', 'Yes', "Can't be in the future"],
  ['Phone number', 'Text', 'No', ''],
  ['Email', 'Text', 'No', 'Must be unique if given'],
];

export const SAMPLE: SamplePage[] = [
  {
    title: 'Register patient',
    purpose: 'A new patient registers online and gets a patient record.',
    steps: [
      'The patient opens the registration form.',
      'The patient fills in the fields below.',
      'The patient clicks Save.',
      'The system creates the patient record and shows "You are registered."',
    ],
    fields: patientFields,
    rules: ['The email must be unique if it is given.', 'The date of birth cannot be in the future.'],
  },
  {
    title: 'Edit patient profile',
    purpose: 'A patient changes their own details.',
    steps: [
      'The patient opens My Profile.',
      'The system shows the current details.',
      'The patient changes the fields below.',
      'The patient clicks Save and the system updates the patient record.',
    ],
    fields: patientFields,
    rules: ['Full name and date of birth cannot be emptied.', 'The email must stay unique.'],
  },
  {
    title: 'Book appointment',
    purpose: 'A patient books an appointment with a doctor.',
    steps: [
      'The patient picks a doctor.',
      'The system shows the free 15-minute slots.',
      'The patient picks a slot and adds a reason.',
      'The patient clicks Confirm.',
      "The system creates the appointment with status Booked and shows the patient's full name and date of birth on the confirmation.",
    ],
    fields: [
      header,
      ['Doctor', 'Pick from a list', 'Yes', ''],
      ['Date and time', 'Date and time', 'Yes', 'Free 15-minute slots only'],
      ['Reason', 'Text', 'No', ''],
      ['Status', 'Booked / Cancelled', 'Yes', 'Set to Booked'],
    ],
    rules: ['One appointment per patient per day.', 'No booking in the past.'],
  },
  {
    title: 'Send reminder SMS',
    purpose: 'The day before an appointment, the system reminds the patient by SMS.',
    steps: [
      "Every day at 08:00, the system finds tomorrow's appointments with status Booked.",
      'For each appointment, the system reads the patient mobile.',
      'The system sends: "Reminder: you see {doctor} tomorrow at {time}."',
    ],
    rules: ['Skip the SMS if the patient has no mobile number.', 'Do not text cancelled appointments.'],
  },
  {
    title: 'Cancel appointment',
    purpose: 'A patient or a staff member cancels a booking.',
    steps: ['The user opens the appointment.', 'The user clicks Cancel and confirms.', 'The system changes the status to Cancelled.'],
    rules: ['An appointment cannot be cancelled less than 2 hours before it starts.', 'Cancelled appointments stay in the list; they are not deleted.'],
  },
];
