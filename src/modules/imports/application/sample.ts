export const sampleCsv = `date,description,amount,direction,category
2026-11-01,Salary,65000,credit,Income
2026-11-03,Rent,18000,debit,Bills
2026-11-05,Spotify,119,debit,Subscriptions
2026-11-07,Netflix,499,debit,Subscriptions
2026-11-12,Swiggy,460,debit,Food & dining
2026-11-18,Uber,280,debit,Transport
2026-11-22,Zomato,620,debit,Food & dining
2026-12-01,Salary,65000,credit,Income
2026-12-03,Rent,18000,debit,Bills
2026-12-05,Spotify,119,debit,Subscriptions
2026-12-07,Netflix,499,debit,Subscriptions
2026-12-10,Swiggy,540,debit,Food & dining
2026-12-12,Internet bill,899,debit,Bills
2026-12-15,Zomato,380,debit,Food & dining
2026-12-17,Metro,200,debit,Transport
2026-12-18,Shopping,1899,debit,Shopping
2026-12-20,Cafe,250,debit,Food & dining
2026-12-21,Shopping refund,499,credit,Refund
2026-12-22,Own account transfer,5000,debit,Transfer
2026-12-24,Swiggy,450,debit,Food & dining`;
export const sampleMapping = {
  date: "date",
  description: "description",
  amount: "amount",
  direction: "direction",
  category: "category",
  dateFormat: "YYYY-MM-DD" as const,
};
