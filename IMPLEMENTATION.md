# Zenith Scheduler Implementation Guide

## 1. App Folder Structure
```text
/
├── public/
│   ├── manifest.json       # PWA Manifest
│   ├── sw.js               # Service Worker (Logic)
│   └── favicon.ico
├── src/
│   ├── components/
│   │   ├── EventModal.tsx  # CRUD UI
│   │   └── CalendarGrid.tsx (Inlined in App.tsx for this demo)
│   ├── lib/
│   │   ├── db.ts           # Hexie.js / IndexedDB Config
│   │   └── utils.ts        # CN Helper
│   ├── App.tsx             # Main Logic & Routing
│   └── main.tsx            # React Entry
├── server.ts               # Express Backend (Web Push)
└── package.json            # Scripts & Deps
```

## 2. Unit Testing Plan (Jest + RTL)

### Date Logic Verification
Match the following test case:
```ts
test('renders Leap Year correctly (Feb 2024)', () => {
  const { getByText } = render(<MonthView currentDate={new Date('2024-02-01')} events={[]} />);
  expect(getByText('29')).toBeInTheDocument(); // 2024 is a leap year
});
```

### Time Zone Conversion
Ensure data integrity across zones:
```ts
test('renders UTC event in local time', () => {
  const utcEvent = { start: new Date('2024-10-10T10:00:00Z'), title: 'Global Sync' };
  const { getByText } = render(<AgendaView events={[utcEvent]} />);
  // Verify formatted time matches the local offset
  expect(getByText(/10:00 AM/)).not.toBeNull(); // Adjust based on local environment
});
```

### Service Worker Mocking
```ts
test('navigator.onLine = false returns cached assets', async () => {
  Object.defineProperty(navigator, 'onLine', { value: false });
  const response = await self.trigger('fetch', new Request('/index.html'));
  expect(response.fromCache).toBe(true);
});
```

### Reminder Trigger
```ts
test('Notification fires at calculated trigger time', () => {
  jest.useFakeTimers();
  const mockNotify = jest.fn();
  global.Notification = mockNotify;
  
  render(<App />); // Starts interval
  jest.advanceTimersByTime(60000); 
  expect(mockNotify).toHaveBeenCalled();
});
```

## 3. Deployment Notes
1. Run `npm install`.
2. Generate VAPID keys using `npx web-push generate-vapid-keys`.
3. Add keys to `.env`.
4. Run `npm run dev`.
