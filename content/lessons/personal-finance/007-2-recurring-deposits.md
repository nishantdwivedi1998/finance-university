id: recurring-deposits
title: Recurring Deposits
day: 7
order: 2
module: personal-finance
covers: Recurring Deposits
level: Beginner
minutes: 14
added: 2026-12-22
summary: How a Recurring Deposit turns small monthly savings into a fixed-rate lump sum, why RD interest is roughly half of an equal-total FD, flexible RDs, missed instalments, DICGC cover and TDS rules.
objective: Explain how a Recurring Deposit works and why it pairs well with monthly salary saving
objective: Work out why each monthly RD instalment earns interest for a different number of months
objective: Compare a Recurring Deposit against a Fixed Deposit and a Savings Account
objective: Know the rules on premature closure, missed instalments, DICGC insurance and TDS on RDs
---

## In one line

A **Recurring Deposit (RD)** is a fixed-rate bank deposit where I put in a fixed amount every month for a chosen tenure, and receive all my monthly deposits plus compounded interest together at maturity.

## Why it exists

A Fixed Deposit is great when I already have a lump sum like ₹1,00,000 sitting in my account. Most salaried people, however, do not start with a big lump sum — we receive a monthly salary and can set aside ₹3,000, ₹5,000 or ₹10,000 every month.

An RD solves that exact problem:
- **Built for monthly earners:** I start with a small amount each month instead of waiting to save a big sum first.
- **Automates "Pay Yourself First":** On Day 5, I saw that saving works best when it is automatic. An RD runs on a **standing instruction (auto-debit)** — the day after salary lands, the bank quietly moves my chosen amount into the RD before I can spend it.
- **Locks in the rate:** Just like an FD, the interest rate is fixed on the day I open the RD, so every monthly instalment earns that locked-in rate until maturity.
- **Ideal for short-term goals:** Buying a laptop in 12 months, funding a yearly insurance premium, planning a family trip in 2 years, or building up my emergency fund.

> If a Fixed Deposit is a water tank filled all at once, a Recurring Deposit is a tank filled one steady bucket every month — and earning FD-like interest as it fills up.

## How it works

### 1. Monthly instalment, tenure and auto-debit

When I open an RD (with a bank or India Post), I pick:
- **Monthly instalment:** The fixed amount I will deposit every month (many banks allow starting from ₹100 or ₹500).
- **Tenure:** Typically 6 months to 10 years in Indian banks (often in multiples of 3 months).
- **Debit date:** A date each month — ideally 1 to 3 days after salary day — when the bank auto-debits my linked savings account.

### 2. How RD interest is calculated

This is the part most people get confused about, and it is actually very simple once I see it clearly:
- **Every monthly instalment is like a mini-FD** that stays with the bank only for the months left until maturity.
- In a **12-month RD**:
  - Month 1's instalment stays with the bank for **12 months**.
  - Month 2's instalment stays for **11 months**.
  - Month 6's instalment stays for **7 months**.
  - Month 12's instalment stays for only **1 month**.

Because Indian banks compound RD interest **quarterly** (just like FDs), each instalment compounds for however many quarters remain until the maturity date.

That explains a very common surprise: **a ₹5,000/month RD for 12 months (₹60,000 total) earns roughly half the interest of a ₹60,000 lump-sum FD for 12 months** at the exact same rate. Nothing is wrong or hidden — in the FD, all ₹60,000 worked for all 12 months; in the RD, the average rupee worked for only **6.5 months**.

### 3. Regular RD vs Flexible RD (Flexi RD)

- **Regular RD:** The monthly instalment is fixed for the full tenure. I cannot increase or decrease it halfway.
- **Flexible RD (Flexi RD):** Offered by several Indian banks. I set a small core monthly amount and can add extra money in months when I have a surplus (such as a bonus or festival gift), within the bank's limits.

### 4. Missed instalments, premature closure and loans

- **Missed instalment:** If my savings account does not have enough balance on the debit date, the bank may charge a small late/default penalty (depending on the bank's terms) and I earn less interest because that instalment entered late. Setting the debit date right after salary day avoids this.
- **Premature closure:** Like an FD, I can usually close an RD before maturity if there is an emergency. The bank pays interest at the rate for the period the deposit actually ran, minus a premature penalty. Partial withdrawals are generally not allowed in a regular RD.
- **Loan / Overdraft against RD:** Many banks let me borrow against my accumulated RD balance instead of closing it early.

### 5. Safety, Tax and TDS

- **Deposit insurance:** RDs with insured banks are covered under **DICGC** up to **₹5,00,000 per depositor per bank** — counted **together** with my savings accounts and FDs at that bank (as of 22 December 2026).
- **Tax on interest:** RD interest is **fully taxable** at my income tax slab rate, just like FD interest. There is no special tax exemption or Section 80C deduction on a regular bank RD.
- **TDS under Section 194A:** Under **Section 194A** of the Income-tax Act, time deposits explicitly include Recurring Deposits. A bank deducts TDS (10% with PAN; 20% without PAN under Section 206AA) if my **combined FD and RD interest** across all branches of that bank exceeds **₹50,000** in a financial year (**₹1,00,000** for senior citizens), as of 22 December 2026. If my total taxable income is below the taxable limit, I can submit **Form 15G** (or **Form 15H** for senior citizens).

## Indian examples

::: example How an RD works in everyday life
1. **Saving for a laptop in 1 year:** Kavya sets up a ₹5,000/month RD for 12 months at an example rate of **7% p.a.** compounded quarterly. She puts in ₹60,000 across the year and walks away with about **₹62,311** — ₹2,311 in interest without ever noticing the monthly auto-debit.
2. **Planning a 2-year family trip:** Rohan sets up a ₹5,000/month RD for 24 months at an example rate of **7% p.a.** He deposits ₹1,20,000 total and receives about **₹1,29,099** at maturity (₹9,099 in interest).
3. **Sinking fund for yearly bills:** Priya pays ₹36,000 a year across car insurance, health insurance and festivals. Instead of panicking once a year, she runs a ₹3,000/month 12-month RD so the full amount plus interest lands right before renewal month.
:::

## Let's do the maths

### Part A — Working out a 12-month RD step by step

::: formula Recurring Deposit maturity (quarterly compounding)
**Maturity Value** = `Sum of [ M × (1 + r ÷ 4)^(k ÷ 3) ]` for `k = n, n−1, ..., 1`

where **M** = monthly instalment, **r** = annual rate as a decimal, **n** = total months, and **k** = months that instalment stays in the bank.
:::

Let's check Kavya's RD: **M = ₹5,000**, **r = 7% (0.07)** (example rate), **n = 12 months**.
- Quarterly factor: `1 + 0.07 ÷ 4 = 1.0175`.
- **Month 1 instalment** (stays 12 months = 4 quarters): `5,000 × (1.0175)^4 = ₹5,359.30` → interest **₹359.30**.
- **Month 6 instalment** (stays 7 months = 7/3 quarters): `5,000 × (1.0175)^(7/3) = ₹5,206.55` → interest **₹206.55**.
- **Month 12 instalment** (stays 1 month = 1/3 quarter): `5,000 × (1.0175)^(1/3) = ₹5,029.00` → interest **₹29.00**.
- Adding all 12 instalments together:
  - **Total deposited:** `₹5,000 × 12 = ₹60,000`
  - **Total interest earned:** **₹2,311** (exact: ₹2,310.66)
  - **Maturity value:** **₹62,311** (exact: ₹62,310.66)

### Part B — Why an RD earns roughly half the interest of an equal-total FD

Compare Kavya's RD with putting the same **₹60,000** into a 1-year FD on Day 1 at the exact same **7% p.a.** quarterly compounding:
1. **1-year FD of ₹60,000:** `60,000 × (1.0175)^4 = ₹64,312` → interest = **₹4,312**.
2. **12-month RD of ₹5,000/month:** Maturity = **₹62,311** → interest = **₹2,311**.
3. **Why the difference?** In the FD, every rupee worked for all **12 months**. In the RD, the instalments worked for 12, 11, 10, ..., 1 month — an average of `(12 + 1) ÷ 2 = 6.5 months`. Notice that `6.5 ÷ 12 = 54.2%`, and `₹2,311 ÷ ₹4,312 = 53.6%` — almost an exact match!

So an RD is **not** paying a worse rate than an FD; it is paying the same rate for the exact time each rupee is actually with the bank.

### Part C — A 2-year RD (how time helps compounding)

If Kavya continues **₹5,000/month** for **24 months** at **7% p.a.** (example rate):
- **Total deposited:** `₹5,000 × 24 = ₹1,20,000` (double the 1-year deposit).
- **Total interest earned:** **₹9,099** (nearly **4 times** the 1-year interest of ₹2,311!).
- **Maturity value:** **₹1,29,099**.

Why almost 4× the interest for 2× the time? Because twice as much money is deposited *and* the average rupee stays twice as long (`12.5` months instead of `6.5` months), plus compounding kicks in harder.

## Try the FD & RD calculator

Switch to **Recurring Deposit (RD)** mode to calculate maturity value, total deposited, interest earned and post-tax return for your own monthly saving target:

::: calc fd-rd

## Compare an RD and an FD side by side

Change the monthly amount, tenure and example rate to see why an RD earns interest month by month while an FD earns on the full lump sum from Day 1:

::: diagram rd-vs-fd

## Comparing Savings Account, RD and FD

| Feature | Savings Account | Recurring Deposit (RD) | Fixed Deposit (FD) |
|---|---|---|---|
| How money goes in | Any amount, any time | Fixed amount every month | One lump sum on Day 1 |
| Interest rate | Modest, can change anytime | Higher, locked in for full tenure | Higher, locked in for full tenure |
| Liquidity | Instant anytime | Locked until maturity (premature closure with penalty) | Locked until maturity (premature closure with penalty) |
| Discipline | Easy to spend by mistake | High — auto-debit builds a habit | High — lump sum stays untouched |
| Best used for | Daily expenses & Tier-1 emergency cash | Monthly saving for 6-month to 5-year goals & sinking funds | Parking a lump sum or bonus for a fixed goal |
| Tax & DICGC | Taxable (80TTA/80TTB rules vary by regime); ₹5 lakh DICGC | Taxable at slab rate; TDS under 194A; ₹5 lakh DICGC | Taxable at slab rate; TDS under 194A; ₹5 lakh DICGC |

## Important terms

::: terms
Recurring Deposit (RD) :: A fixed-rate bank deposit where a fixed instalment is deposited every month for a chosen tenure and repaid with compounded interest at maturity.
Monthly Instalment :: The fixed amount deposited each month into a Recurring Deposit.
Standing Instruction (Auto-Debit) :: An instruction given to a bank to automatically transfer a fixed amount on a set date every month, commonly used to fund RDs.
Maturity Value :: The final amount received when a deposit ends — equal to the total money deposited plus all interest earned.
Flexible RD (Flexi RD) :: A variant of Recurring Deposit that allows varying the monthly deposit above a core minimum amount when I have extra cash.
Reinvestment Risk :: The risk that when a deposit matures, prevailing interest rates will be lower than the rate my old deposit was earning.
:::

## Common mistakes

::: mistake Watch out for these traps
- **Expecting FD-sized interest on an RD:** Forgetting that later instalments stay in the bank for fewer months leads to disappointment. Use the calculator so you know the exact maturity figure upfront.
- **Setting the RD debit date at month-end:** If my account is low at month-end, the auto-debit can bounce and trigger a late penalty. Schedule it 1–3 days after salary day.
- **Thinking RDs have no TDS:** Under Section 194A, RD interest is clubbed with FD interest at the same bank for the ₹50,000 / ₹1,00,000 TDS threshold.
- **Opening an RD when I already have the lump sum:** If I already have ₹60,000 today, putting it straight into an FD earns nearly twice the interest of dripping ₹5,000/month into an RD from my savings account.
- **Using an RD for 15-year wealth building:** Like FDs, RDs are safe and predictable, but after tax and inflation they work best for short- and medium-term goals (6 months to 5 years), not long-term compounding.
:::

## Try it yourself

::: exercise Set up a goal-based RD plan
1. Pick one upcoming short-term goal within the next 1 to 3 years (for example a laptop, a trip, a family gift, or my annual insurance sinking fund).
2. Decide the target amount and how many months away it is.
3. Open the **FD & RD Calculator** above in **RD mode**, enter a comfortable monthly instalment and an example bank rate, and see how close it gets to my target.
4. Check which date my salary arrives and pick an auto-debit date 2 days later.
5. Check my existing FD + RD interest in that bank so I know whether I am anywhere near the ₹50,000 Section 194A TDS threshold.
:::

## Quiz

::: quiz
? How does a Recurring Deposit (RD) differ from a Fixed Deposit (FD) in how money is deposited?
- An RD requires at least ₹1 lakh upfront
+ An RD takes a fixed deposit every month, while an FD takes a single lump sum at the start
- An RD can only be opened by businesses
- An RD does not pay any interest
= An RD builds a lump sum through fixed monthly instalments, whereas an FD locks in a single lump sum on Day 1.

? Why does a 12-month RD of ₹5,000/month (₹60,000 total) earn roughly half the interest of a 1-year ₹60,000 FD at the same interest rate?
- Because banks pay half the advertised interest rate on RDs
- Because RDs do not compound interest
+ Because each monthly instalment stays in the bank only for the remaining months until maturity, averaging about 6.5 months instead of 12
- Because TDS is cut every month on an RD
= Only the first instalment earns interest for all 12 months; later instalments stay for fewer months, so the average holding period is 6.5 months.

? In a 12-month RD, which monthly instalment earns the most interest?
+ The 1st instalment
- The 6th instalment
- The 12th instalment
- All 12 instalments earn the exact same interest
= The 1st instalment stays with the bank for all 12 months, so it compounds the longest and earns the most interest.

? Are Recurring Deposits covered under Section 194A TDS rules (as of 22 December 2026)?
- No, RDs are completely exempt from TDS
+ Yes — time deposits include RDs, and TDS applies if combined FD + RD interest across all branches of a bank exceeds ₹50,000 in a financial year (₹1,00,000 for senior citizens)
- Only if the monthly instalment is above ₹10,000
- Only for tenures longer than 5 years
= Income Tax India's Section 194A rules explicitly include RDs as time deposits and club FD and RD interest across all branches of a bank.

? When is the best day of the month to schedule an RD standing instruction (auto-debit)?
- On the last day of the month when balance is lowest
+ 1 to 3 days after salary is credited, so the saving happens automatically before spending and the debit does not bounce
- On a different random date each month
- Only once a year
= Auto-debiting right after salary day enforces "Pay Yourself First" and avoids missed-instalment penalties.

? Suppose I already have ₹60,000 sitting idle in my savings account and won't need it for 1 year. Which usually earns more interest at the same 7% rate?
- Dripping ₹5,000/month into a 12-month RD
+ Putting all ₹60,000 into a 1-year Fixed Deposit right away
- Both earn the exact same rupee amount
- Keeping it in a current account
= Putting the full ₹60,000 into an FD on Day 1 lets all ₹60,000 earn 7% for the full 12 months (about ₹4,312 vs ₹2,311 in the RD).

? How does DICGC deposit insurance treat my Recurring Deposit?
- RDs are not insured by DICGC
- RDs get a separate ₹5 lakh limit apart from savings and FDs
+ RDs are insured by DICGC up to ₹5,00,000 per depositor per bank, combined with savings accounts and FDs in that bank
- DICGC insures only the principal, never interest
= DICGC's ₹5,00,000 limit per depositor per bank covers principal and interest across all deposit accounts (savings, current, FD and RD) in that bank combined.

? What is a Flexible RD (Flexi RD)?
- An RD whose interest rate changes every week
+ An RD that lets me deposit extra amounts above a core monthly instalment when I have surplus cash
- An RD that invests in the stock market
- An RD with zero income tax
= A Flexi RD pairs a small core monthly deposit with the freedom to top up in surplus months, within bank rules.
:::

## Key takeaways

::: takeaways
- A **Recurring Deposit** turns a fixed monthly auto-debit into a predictable, fixed-rate lump sum — a natural partner to "Pay Yourself First".
- Each monthly instalment earns quarterly compounded interest only for the **remaining months** until maturity, which is why a 12-month RD earns roughly half the interest of an equal-total lump-sum FD.
- **Schedule auto-debit right after salary day** so instalments never bounce and saving happens before spending.
- RDs are covered by **DICGC** up to **₹5,00,000 per depositor per bank** (combined with savings and FDs, as of 22 December 2026).
- RD interest is **fully taxable** at my slab rate and is clubbed with FD interest for **Section 194A TDS** (₹50,000 threshold; ₹1,00,000 for senior citizens, as of 22 December 2026).
- With this lesson, the **Banking** chapter is complete — next up is Credit Cards and Credit Score.
:::

## Further reading

- [RBI — Commercial Banks: Interest Rate on Deposits Directions, 2025](https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=13157) — rules governing term deposits, including recurring deposits.
- [Income Tax Department — Threshold limits under Income-tax Act (Section 194A)](https://incometaxindia.gov.in/Documents/Left%20Menu/Threshold_limits_tax_deductor.htm) — confirms that time deposits include recurring deposits for the ₹50,000 / ₹1,00,000 TDS threshold.
- [DICGC — A Guide to Deposit Insurance](https://www.dicgc.org.in/guide-to-deposit-insurance) — deposit insurance coverage for bank recurring deposits.
