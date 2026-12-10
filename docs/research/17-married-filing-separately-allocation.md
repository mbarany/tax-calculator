# 17. Married filing separately: how each item is divided between the two returns (federal, New Jersey, New York)

Researched 2026-12-10. Every quote below was fetched in this session from the URL given with it. PDFs were downloaded
with a generic client and converted to text; words split across lines in the PDFs are rejoined, and line breaks are
turned into spaces. Em dashes inside quoted text are written as a spaced hyphen ( - ); nothing else in a quote is
changed. Where a source could not be fetched or says nothing, this file says "not found" and what was tried. Page
numbers for IRS and New York documents are PDF page numbers; for the NJ-1040 booklet they are the printed booklet page
numbers (PDF page minus 2).

Scope: a married couple, both full-year New Jersey residents, living together all year, in a state that is not a
community property state, filing separate federal returns, separate New Jersey NJ-1040 returns and separate New York
returns (IT-203 for a nonresident who works in New York; IT-201 noted for the planned New York resident case). Tax years
2025 and 2026.

## Answer

The general federal rule is in Pub. 504: "If you and your spouse file separate returns, you should each report only
your own income, deductions, and credits on your individual return" (S1). New Jersey and New York follow the federal
filing status: separate federal returns mean separate state returns (S18, S21, S22). Each state then builds its return
from that spouse's own (separate) federal figures, with a few state rules of its own.

| # | Item | Federal rule | New Jersey | New York | Default the calculator can use |
|---|---|---|---|---|---|
| 1 | Wages, 401(k), health premiums, health FSA, HSA through payroll | Each spouse reports only their own (S1, S2) | Same filing status as federal; each spouse's own W-2 (S18) | Federal amount column is that spouse's separate federal return (S21) | Each spouse's own payroll items stay on that spouse's return. Official basis: S1, S2 |
| 2 | Income tax withheld | "credit only for the tax withheld from your own income" (S3) | Each spouse's own W-2 withholding (follows from separate returns; no NJ text found that says it in words) | No NY text found that says it in words | Own withholding on own return. Official basis: S3 (federal); state: follows from separate returns, no explicit quote |
| 3 | Interest, dividends, gains | Share "determined by local law" for joint tenants, tenants by the entirety, tenants in common (S3, S4) | NJ multiple-party deposit account law: joint account belongs in proportion to net contributions, "In the absence of proof of net contributions, the account belongs in equal shares" (S20). No NJ tax text found | No NY tax text found. Banking Law 675 makes a two-name bank account joint tenancy (S27, partial) | Account in one name: all to that spouse. Joint account: half each. Basis: S3, S4 plus S20 (NJ bank deposit accounts only; brokerage accounts not covered by S20) |
| 4 | Property tax, mortgage interest (home held as tenants by the entirety) | Each deducts only what they "alone paid" (S1 Table 1, S3, S6) | Property tax deduction or credit: each spouse enters one-half of the taxes, regardless of who paid; deduction cap $7,500 each, credit $25 each (S18) | IT-196 Table 1: same as federal, "you alone paid" (S23) | Federal and NY: half each when paid from a joint account (no official text for joint-account payment; see Open questions). NJ: half each (official, S18) |
| 5 | State income tax paid (federal SALT and NY IT-196) | Separate state returns: "the state income tax you alone paid" (S1) | Not applicable (NJ has no deduction for state income tax) | IT-196 Table 1: same (S23) | Each spouse's own state withholding and payments. Basis: S1, S23 |
| 6 | Cash donations | Not found for joint funds (Pub. 504 Table 1, Pub. 526 and Schedule A instructions searched). General rule: own deductions only (S1) | No NJ donation deduction (file 05) | Not in IT-196 Table 1 (S23) | Half each when paid from joint funds. No official basis; analogy to the medical-expense row of S1 Table 1 |
| 7 | Itemize or standard deduction | If either spouse itemizes, the other cannot take the standard deduction (IRC 63(c)(6), S1, S2) | No standard deduction in NJ | Both take NY standard or both itemize on NY returns; independent of the federal choice (S21, S22, S23) | Federal: compare (both itemize) with (both standard), take the cheaper pair. NY: same, separately |
| 8 | State and local tax cap | Half: 2025 $20,000, phase-down above $250,000 MAGI, floor $5,000; 2026 $20,200, above $252,500, floor $5,000 (S10, S16, IRC 164) | n/a | NY itemized deduction is not subject to the federal cap (S23) | Use the MFS numbers per spouse on own MAGI |
| 9 | Children (child tax credit, credit for other dependents) | Each child is claimed by one spouse only. Spouses may choose; if both claim, the child goes to the parent the child lived with longer, then to the higher AGI (S2, IRC 152(c)(4)). Credits follow the child. Phase-out starts at $200,000 MAGI (S11) | Dependent exemptions follow the federal dependent (S18). NJ child tax credit: not allowed for MFS (S18) | NY dependent exemption follows the federal dependent (S21). Empire State child credit (residents only): MFS threshold $55,000 (S25) | Ask who claims each child. Default: all children on the higher-AGI spouse (the IRS tie-break result if both claimed). Basis: S2, IRC 152(c)(4)(B)(ii) |
| 10 | Earned income credit | Not allowed: spouses lived together (IRC 32(d), S8) | NJEITC not allowed: did not live apart last six months (S18) | Follows federal (IT-215 requires the federal credit; not in this file's scope beyond that) | 0 on both returns while the "lived together all year" assumption holds |
| 11 | Child and dependent care credit | Not allowed: married, separate return, did not live apart last 6 months (IRC 21(e)(2), (4); S9) | NJ care credit: MFS only if the federal exceptions are met (S18), so not allowed | IT-216: not allowed unless "considered unmarried" (S24) | 0 on all three returns |
| 12 | Dependent care FSA exclusion | Limit per separate-return spouse: $2,500 (2025), $3,750 (2026); limited also by the other spouse's earned income; only the spouse who treats the child as a qualifying child can take it (IRC 129, S9, S2) | Not researched for MFS (NJ treatment of the FSA is in file 08) | Not researched for MFS | Exclude up to the MFS limit on the FSA spouse's return; the excess is taxable wages there. That spouse must claim at least one child under 13 |
| 13 | HSA, family coverage | Family limit "divided equally between them unless they agree on a different division" (IRC 223(b)(5), S7, S12) | No MFS text found | No MFS text found | Split to match each spouse's actual payroll contributions when the total fits the family limit (allowed by "agree on a different division"); otherwise equal halves |
| 14 | Health FSA | Limit is per employee ($3,300 for 2025); no separate-return rule found (S7) | n/a | n/a | No change for MFS |
| 15 | Net investment income tax, Additional Medicare Tax | Threshold $125,000 each (IRC 1411(b)(2), 3101(b)(2), S13, S14) | n/a | n/a | Use $125,000 on each return |
| 16 | Alternative minimum tax | Exemption half of joint ($68,500 for 2025), plus an add-back above $900,350 (S15, IRC 55(d)) | n/a | n/a | Use the MFS column; add the extra AMTI amount when it applies |
| 17 | Capital loss limit | $1,500 (IRC 1211(b), S1) | n/a | n/a | Not relevant while the calculator takes gains only |
| 18 | 2026 donation rules | Non-itemizer deduction up to $1,000 for MFS ($2,000 is joint only); 0.5% floor on each spouse's own base (IRC 170, S16, S10) | n/a | n/a | $1,000 cap per spouse; floor on own AGI |
| 19 | Filing requirement for states | n/a | "If you file separate federal returns, you must also file separate State returns" (S18) | Must use same filing status as federal (S21, S22) | Separate on all three |

The three rules most likely to be implemented wrongly:

1. New Jersey property tax: each spouse enters half of the property tax "due and paid" no matter who paid it, and the
   caps become $7,500 deduction and $25 credit per return (S18). This is different from the federal and New York rule
   ("you alone paid").
2. New York household credit on a separate return uses the AGI from both returns and the dependents from both returns
   (S21 table 3 and Note 4). It is not computed on one spouse's figures alone.
3. The dependent care FSA: on a separate return while living together, the exclusion is capped at $2,500 (2025) or
   $3,750 (2026), and the cap uses the other spouse's earned income on Form 2441 line 19; the spouse whose payroll runs
   the FSA must be the one who claims the child, or the exclusion is disallowed (S9, S2 Examples 6 and 7). A household
   that puts $5,000 (2025) through one spouse's payroll gets $2,500 added back to that spouse's taxable wages.

## Sources and verbatim quotes

### S1. IRS Publication 504, Divorced or Separated Individuals (2025), dated Nov 13, 2025

URL: https://www.irs.gov/pub/irs-pdf/p504.pdf (cover: "For use in preparing 2025 Returns")

Married filing separately, general rule (page 4):

> "If you and your spouse file separate returns, you should each report only your own income, deductions, and credits
> on your individual return. You can file a separate return even if only one of you had income."

> "Community or separate income. If you live in a community property state and file a separate return, your income may
> be separate income or community income for income tax purposes."

> "Itemized deductions. If you and your spouse file separate returns and one of you itemizes deductions, the other
> spouse can't use the standard deduction and should also itemize deductions."

Special rules list (page 4). The PDF text layer prints the item numbers 4 to 11 out of order; the items are quoted in
the order they appear:

> "1. Your tax rate is generally higher than it would be on a joint return."

> "2. Your exemption amount for figuring the alternative minimum tax is half of that allowed on a joint return."

> "3. You can't take the credit for child and dependent care expenses in most cases, and the amount you can exclude
> from income under an employer's dependent care assistance program is limited to $2,500 (instead of $5,000 on a joint
> return). If you're legally separated or living apart from your spouse, you may be able to file a separate return and
> still take the credit. See Pub. 503 for more information."

> "You can't take the earned income credit unless you have a qualifying child."

> "If you lived with your spouse at any time during the tax year: a. You can't claim the credit for the elderly or the
> disabled, and b. You will have to include in income a higher percentage (up to 85%) of any social security or
> equivalent railroad retirement benefits you received."

> "The following credits and deductions are reduced at income levels that are half those for a joint return. a. The
> child tax credit. b. The retirement savings contributions credit."

> "Your capital loss deduction limit is $1,500 (instead of $3,000 on a joint return)."

> "If your spouse itemizes deductions, you can't claim the standard deduction. If you can claim the standard deduction,
> your basic standard deduction is half the amount allowed on a joint return."

> "You can't take the education credits (the American opportunity and lifetime learning credits) or the deduction for
> student loan interest."

> "Dividing itemized deductions. You may be able to claim itemized deductions on a separate return for certain expenses
> that you paid separately or jointly with your spouse. See Table 1."

Table 1, Itemized Deductions on Separate Returns (page 5):

> "This table shows itemized deductions you can claim on your married filing separate return whether you paid the
> expenses separately with your own funds or jointly with your spouse. Caution: If you live in a community property
> state, these rules don't apply. See Community Property."

Rows, quoted as "IF you paid ... AND you ... THEN you can deduct on your separate federal return ...":

> "medical expenses | paid with funds deposited in a joint checking account in which you and your spouse have an equal
> interest | half of the total medical expenses, subject to certain limits, unless you can show that you alone paid the
> expenses."

> "state income tax | file a separate state income tax return | the state income tax you alone paid during the year."

> "state income tax | file a joint state income tax return and you and your spouse are jointly and individually liable
> for the full amount of the state income tax | the state income tax you alone paid during the year."

> "state income tax | file a joint state income tax return and you're liable for only your own share of state income
> tax | the smaller of: the state income tax you alone paid during the year; or the total state income tax you and your
> spouse paid during the year multiplied by the following fraction. The numerator is your gross income and the
> denominator is your combined gross income."

> "property tax | paid the tax on property held as tenants by the entirety | the property tax you alone paid."

> "mortgage interest | paid the interest on a qualified home held as tenants by the entirety | the mortgage interest you
> alone paid."

> "casualty loss | have a casualty loss resulting from a federally declared disaster on a home you own as tenants by
> the entirety | half of the loss, subject to the deduction limits. Neither spouse may report the total casualty loss."

Considered unmarried (page 6):

> "Considered unmarried. You are considered unmarried on the last day of the tax year if you meet all of the following
> tests. • You file a separate return. A separate return includes a return claiming married filing separately, single,
> or head of household filing status. • You paid more than half the cost of keeping up your home for the tax year.
> • Your spouse didn't live in your home during the last 6 months of the tax year. Your spouse is considered to live in
> your home even if your spouse is temporarily absent due to special circumstances. See Temporary absences, later.
> • Your home was the main home of your child, stepchild, or foster child for more than half the year."

Joint return after separate returns (page 4):

> "If either you or your spouse (or both of you) file a separate return, you can generally change to a joint return
> within 3 years from the due date (not including extensions) of the separate return or returns."

> "Separate returns after joint return. After the due date of your return, you and your spouse can't file separate
> returns if you previously filed a joint return."

Tip on comparing (page 3):

> "If both you and your spouse have income, you should usually figure your tax on both a joint return and separate
> returns (using the filing status of married filing separately) to see which gives the two of you the lower combined
> tax."

Community property states (later in the publication, used only to confirm NJ and NY are not on the list):

> "Community property states. Community property states include: • Arizona, • California, • Idaho, • Louisiana,
> • Nevada, • New Mexico, • Texas,"

(The PDF text layer breaks the list there; the full list is in S5.)

### S2. IRS Publication 501, Dependents, Standard Deduction, and Filing Information (2025)

URL: https://www.irs.gov/pub/irs-pdf/p501.pdf (cover: "For use in preparing 2025 Returns")

Married filing separately (page 7):

> "If you file a separate return, you generally report only your own income, credits, and deductions."

> "Use the Married filing separately column of the Tax Table, or Section C of the Tax Computation Worksheet, to figure
> your tax."

Special rules (pages 7 and 8):

> "3. You can't take the credit for child and dependent care expenses in most cases, and the amount you can exclude
> from income under an employer's dependent care assistance program is limited to $2,500 (instead of $5,000 on a joint
> return). However, if you are legally separated or living apart from your spouse, you may be able to file a separate
> return and still take the credit."

> "4. You can't take the earned income credit unless you have a qualifying child and meet certain other requirements."

> "The following credits and deductions are reduced at income levels half those for a joint return. a. The child tax
> credit and the credit for other dependents. b. The retirement savings contributions credit."

> "Your capital loss deduction limit is $1,500 (instead of $3,000 on a joint return). If your spouse itemizes
> deductions, you can't claim the standard deduction. If you can claim the standard deduction, your basic standard
> deduction is half the amount allowed on a joint return."

Qualifying child of more than one person (page 15):

> "Although the child is a qualifying child of each of these persons, generally only one person can actually treat the
> child as a qualifying child to take all of the following tax benefits (provided the person is eligible for each
> benefit). 1. The child tax credit, credit for other dependents, or additional child tax credit. 2. Head of household
> filing status. 3. The credit for child and dependent care expenses. 4. The exclusion from income for dependent care
> benefits. 5. The earned income credit. The other person can't take any of these benefits based on this qualifying
> child. In other words, you and the other person can't agree to divide these tax benefits between you."

(The PDF prints "2. 3. Head of household filing status. The credit for..." with the numbers out of order; the list
order is as quoted.)

> "If the parents don't file a joint return together but both parents claim the child as a qualifying child, the IRS
> will treat the child as the qualifying child of the parent with whom the child lived for the longer period of time
> during the year. If the child lived with each parent for the same amount of time, the IRS will treat the child as the
> qualifying child of the parent who had the higher AGI for the year."

Page 17:

> "Subject to these tiebreaker rules, you and the other person may be able to choose which of you claims the child as a
> qualifying child."

Example 6, separated parents (page 17). The spouses lived together until August 1, so it is not the all-year case, but
it states each consequence for married parents who file separately without living apart for the last 6 months:

> "You and your spouse will file separate returns. Your spouse agrees to let you treat your child as a qualifying child.
> This means, if your spouse doesn't claim your child as a qualifying child, you can claim this child as a qualifying
> child for the child tax credit and the exclusion for dependent care benefits (assuming you otherwise qualify for both
> tax benefits). However, you can't claim head of household filing status because you and your spouse didn't live apart
> for the last 6 months of the year. As a result, your filing status is married filing separately. You can't claim the
> earned income credit because you don't meet the requirements for certain separated spouses to claim the earned income
> credit when they don't file a joint return."

> "You also can't take the credit for child and dependent care expenses because your fling status is married filing
> separately and you and your spouse didn't live apart for the last 6 months of 2025."

("fling" [sic] in the source.)

Example 7, both claim the same child (page 17):

> "In this case, only your spouse will be allowed to treat your child as a qualifying child. This is because, during
> 2025, the child lived with your spouse longer than with you. If you claimed the child tax credit for your child, the
> IRS will disallow your claim to the child tax credit. If you don't have another qualifying child or dependent, the IRS
> will also disallow your claim to the exclusion for dependent care benefits."

Support test and multiple support agreement, for adult "other dependents" (qualifying relatives):

> "Support Test (To Be a Qualifying Relative) To meet this test, you must generally provide more than half of a
> person's total support during the calendar year. However, if two or more persons provide support, but no one person
> provides more than half of a person's total support, see Multiple Support Agreement, later."

> "Multiple Support Agreement Sometimes no one provides more than half of the support of a person. Instead, two or more
> persons, each of whom would be able to claim the person as a dependent but for the support test, together provide
> more than half of the person's support. When this happens, you can agree that any one of you who individually
> provides more than 10% of the person's support, but only one, can claim that person as a dependent. Each of the others
> must sign a statement agreeing not to claim the person as a dependent for that year."

Note: a 2026 draft of Pub. 501 was requested at https://www.irs.gov/pub/irs-dft/p501--dft.pdf. The file served there is
an early draft whose cover reads "For use in preparing 2025 Returns", and it still says "$2,500 (instead of $5,000 on a
joint return)". It is not a 2026 edition and is not used.

### S3. IRS Publication 17, Your Federal Income Tax (2025)

URL: https://www.irs.gov/pub/irs-pdf/p17.pdf (cover: "For use in preparing 2025 Returns")

Withholding on separate returns (page 46):

> "Separate Returns If you are married but file a separate return, you can take credit only for the tax withheld from
> your own income. Don't include any amount withheld from your spouse's income. However, different rules may apply if
> you live in a community property state."

Joint accounts, interest (chapter 6, page 57 to 58; the PDF text layer splits the sentence across a column, rejoined):

> "Joint accounts. If two or more persons hold property (such as a savings account or bond) as joint tenants, tenants by
> the entirety, or tenants in common, each person's share of any interest from the property is determined by local law."

Real estate taxes, tenants by the entirety (page 98):

> "Tenants by the entirety. If you and your spouse held property as tenants by the entirety and you file separate
> federal returns, each of you can deduct only the taxes each of you paid on the property."

### S4. IRS Publication 550, Investment Income and Expenses (2025)

URL: https://www.irs.gov/pub/irs-pdf/p550.pdf (cover: "For use in preparing 2025 Returns")

> "Joint accounts. If two or more persons hold property (such as a savings account, bond, or stock) as joint tenants,
> tenants by the entirety, or tenants in common, each person's share of any interest or dividends from the property is
> determined by local law."

> "TIN for joint account. Generally, if the funds in a joint account belong to one person, list that person's name first
> on the account and give that person's TIN to the payer. (See Joint accounts, later, for information on who owns the
> funds in a joint account.) If the joint account contains combined funds, give the TIN of the person whose name is
> listed first on the account. These rules apply to both a joint ownership by a married couple, and to a joint
> ownership by other individuals."

> "Both co-owners' funds used. If you and the other co-owner each contribute part of the bond's purchase price, the
> interest generally is taxable to each of you in proportion to the amount each of you paid." (This sentence is about
> U.S. savings bonds held by co-owners.)

No Pub. 550 text was found that states how capital gains on a jointly held brokerage account are split. Searched for
"joint account", "local law", "co-owner" and "nominee".

### S5. IRS Publication 555, Community Property (Rev. December 2024)

URL: https://www.irs.gov/pub/irs-pdf/p555.pdf

> "Married individuals. This publication is for married taxpayers who are domiciled in one of the following community
> property states. • Arizona. • California. • Idaho. • Louisiana. • Nevada. • New Mexico. • Texas. • Washington.
> • Wisconsin."

New Jersey and New York are not on the list. The same page also mentions an elective "community property" regime under
"Alaska, Tennessee, and South Dakota state laws"; New Jersey and New York are not named there either.

### S6. IRS Publication 936, Home Mortgage Interest Deduction (2025)

URL: https://www.irs.gov/pub/irs-pdf/p936.pdf (cover: "For use in preparing 2025 Returns")

> "Home mortgage interest. You can deduct home mortgage interest on the first $750,000 ($375,000 if married filing
> separately) of indebtedness. However, higher limitations ($1 million ($500,000 if married filing separately)) apply if
> you are deducting mortgage interest from indebtedness incurred before December 16, 2017."

> "Married taxpayers. If you're married and file a joint return, your qualified home(s) can be owned either jointly or
> by only one spouse. Separate returns. If you're married filing separately and you and your spouse own more than one
> home, you can each take into account only one home as a qualified home. However, if you both consent in writing, then
> one spouse can take both the main home and a second home into account."

> "More than one borrower. If you and at least one other person (other than your spouse if you file a joint return) were
> liable for and paid interest on a mortgage that was for your home, and the other person received a Form 1098 showing
> the interest that was paid during the year, attach a statement to your paper return explaining this. Show how much of
> the interest each of you paid, and give the name and address of the person who received the form. Deduct your share
> of the interest on Schedule A (Form 1040), line 8b, and print "See attached" next to the line."

Reading: on separate returns the spouse is "at least one other person", so each spouse deducts the interest that spouse
paid. No Pub. 936 text was found on payments from a joint account.

### S7. IRS Publication 969, Health Savings Accounts and Other Tax-Favored Health Plans (2025), dated Feb 11, 2026

URL: https://www.irs.gov/pub/irs-pdf/p969.pdf (the same file was also served at
https://www.irs.gov/pub/irs-prior/p969--2025.pdf)

> "Rules for married people. If either spouse has family HDHP coverage, both spouses are treated as having family HDHP
> coverage. If each spouse has family coverage under a separate plan, the contribution limit for 2025 is $8,550. You
> must reduce the limit on contributions, before taking into account any additional contributions, by the amount
> contributed to both spouses' Archer MSAs. After that reduction, the contribution limit is split equally between the
> spouses unless you agree on a different division."

> "Caution: The rules for married people apply only if both spouses are eligible individuals. If both spouses are 55 or
> older and not enrolled in Medicare, each spouse's contribution limit is increased by the additional contribution. If
> both spouses meet the age requirement, the total contributions under family coverage can't be more than $10,550. Each
> spouse must make the additional contribution to their own HSA."

> "Tip: Each spouse who is an eligible individual who wants an HSA must open a separate HSA. You can't have a joint HSA."

Health FSA (page 16):

> "Amount of Contribution For tax years beginning in 2025, the dollar limitation under Code section 125(i) on voluntary
> employee salary reductions for contributions to health flexible spending arrangements is $3,300."

No Pub. 969 text was found that changes the health FSA limit for a married person filing separately. Searched for
"spouse", "married", "separate" in the FSA chapter.

### S8. IRS Publication 596, Earned Income Credit (2025)

URL: https://www.irs.gov/pub/irs-prior/p596--2025.pdf (the current-path file https://www.irs.gov/pub/irs-pdf/p596.pdf is
already the 2026 edition, cover "For use in preparing 2026 Returns")

> "If you are married, you must usually file a joint return to claim the EIC. However, there is a special rule for
> separated spouses."

> "Special rule for separated spouses. You can claim the EIC if you are married, not filing a joint return, had a
> qualifying child who lived with you for more than half of 2025, and either of the following apply. • You lived apart
> from your spouse for the last 6 months of 2025, or • You are legally separated according to your state law under a
> written separation agreement or a decree of separate maintenance and you didn't live in the same household as your
> spouse at the end of 2025."

### S9. IRS Instructions for Form 2441, Child and Dependent Care Expenses (2025, dated Jul 22, 2025) and 2026 draft

URLs: https://www.irs.gov/pub/irs-pdf/i2441.pdf (2025); https://www.irs.gov/pub/irs-dft/i2441--dft.pdf (2026 DRAFT)

2025:

> "Married Persons Filing Separately Generally, married persons must file a joint return to claim the credit. If your
> filing status is married filing separately and all of the following apply, you are considered unmarried for purposes
> of claiming the credit on Form 2441. • You lived apart from your spouse during the last 6 months of 2025. • Your home
> was the qualifying person's main home for more than half of 2025. • You paid more than half of the cost of keeping up
> that home for 2025."

> "If you meet all of the requirements to be treated as unmarried and meet items 2 through 5 listed earlier, you can
> generally take the credit or the exclusion. If you don't meet all of the requirements to be treated as unmarried, you
> can't generally take the credit. However, you can generally take the exclusion if you meet items 2 through 5."

> "Line 19 If your filing status is married filing separately, see Married Persons Filing Separately, earlier. Are you
> considered unmarried under that rule? Yes. Enter your earned income (from line 18) on line 19. No. Enter your
> spouse's earned income on line 19."

> "Line 21 Enter on line 21 the maximum amount that you may exclude for the year under your dependent care plan. For
> 2025, the maximum amount that can be excluded from your income through a dependent care assistance program is $5,000
> ($2,500 if married filing separately)."

2026 DRAFT (same "Married Persons Filing Separately" text with "2026"), plus:

> "Line 21 Enter on line 21 the maximum amount that you may exclude for the year under your dependent care plan.
> Beginning in 2026, employers may increase the maximum amount that can be excluded from an employee's income through a
> dependent care assistance program. The maximum amount is increased to $7,500 (previously $5,000). For married
> employees filing separate returns who are required to enter their spouse's earned income on line 19, the maximum
> amount is increased to $3,750 (previously $2,500). Your employer can tell you whether your dependent care plan was
> amended to increase the amount that can be excluded."

### S10. IRS Instructions for Schedule A (2025) and 2026 draft

URLs: https://www.irs.gov/pub/irs-pdf/i1040sca.pdf (2025); https://www.irs.gov/pub/irs-dft/i1040sca--dft.pdf (2026 DRAFT)

2025:

> "State and local tax (SALT) deduction limit increased. The overall limit on the deduction for state and local income,
> sales, and property taxes has increased to $40,000 ($20,000 if married filing separately). The overall limit is
> reduced if your modified adjusted gross income is more than $500,000 ($250,000 if married filing separately) but will
> not be reduced below $10,000 ($5,000 if married filing separately)."

> "If you and your spouse paid expenses jointly and are filing separate returns for 2025, see Pub. 504 to figure the
> portion of joint expenses that you can claim as itemized deductions."

State and Local Tax Deduction Worksheet, last line:

> "State and local tax deduction. Enter the smaller of the amount on line 9 (half the amount on line 9 if married filing
> separately) or the amount from Schedule A, line 5d here and on Schedule A, line 5e"

2026 DRAFT:

> "Enter $505,000 ($252,500 if married filing separately)" (worksheet line 5)

> "Charitable contribution deduction floor. Beginning in 2026, you can only deduct charitable contributions that are
> more than 0.5% of your adjusted gross income. Any amount that falls under the 0.5% can't be deducted in 2026."

> "Line 18. Your itemized deductions will be reduced by 5.4% of the lesser of (1) your total itemized deductions or (2)
> the amount your taxable income, plus your itemized deductions, that is more than the following amounts. • $768,700 if
> married filing jointly or qualifying surviving spouse. • $640,600 if head of household or single. • $384,350 if
> married filing separately."

> "For qualifying debt taken out after December 15, 2017, you can only deduct home mortgage interest on up to $750,000
> ($375,000 if you are married filing separately) of that debt."

### S11. IRS Instructions for Schedule 8812 (2025)

URL: https://www.irs.gov/pub/irs-pdf/i1040s8.pdf

> "2. Your modified adjusted gross income (AGI) is more than the amount shown below for your filing status. • Married
> filing jointly -$400,000 • All other filing statuses -$200,000"

(The source writes "–$400,000" with an en dash before the amount.)

### S12. IRS Instructions for Form 8889, Health Savings Accounts (2025), dated Nov 25, 2025

URL: https://www.irs.gov/pub/irs-pdf/i8889.pdf

> "Line 6 Spouses who have separate HSAs and had family coverage under an HDHP at any time during 2025, use the
> following rules to figure the amount on line 6. • If you are treated as having family coverage for each month, divide
> the amount on line 5 equally between you and your spouse, unless you both agree on a different allocation (such as
> allocating nothing to one spouse). Enter your allocable share on line 6."

### S13. IRS Instructions for Form 8959, Additional Medicare Tax (2025)

URL: https://www.irs.gov/pub/irs-pdf/i8959.pdf

> "Filing status Threshold amount Married filing jointly $250,000 Married filing separately $125,000 Single $200,000
> Head of household $200,000 Qualifying surviving spouse $200,000"

Example (page 2), showing the employer does not withhold below $200,000 while the separate-return threshold is
$125,000:

> "Don's wages don't exceed $200,000. Therefore, Don's employer didn't withhold Additional Medicare Tax. However, Don is
> liable for Additional Medicare Tax on $75,000 of wages ($200,000 in wages minus the $125,000 threshold for a married
> filing separately return)."

### S14. IRS Instructions for Form 8960, Net Investment Income Tax (2025)

URL: https://www.irs.gov/pub/irs-pdf/i8960.pdf

> "The applicable threshold amount is based on your filing status. • Married filing jointly or Qualifying surviving
> spouse is $250,000. • Married filing separately is $125,000. • Single or Head of household is $200,000."

### S15. IRS Instructions for Form 6251, Alternative Minimum Tax (2025)

URL: https://www.irs.gov/pub/irs-pdf/i6251.pdf

> "Exemption amount. The exemption amount on Form 6251, line 5, has increased to $88,100 ($137,000 if married filing
> jointly or qualifying surviving spouse; $68,500 if married filing separately). Also, the amount used to determine the
> phaseout of your exemption has increased to $626,350 ($1,252,700 if married filing jointly or qualifying surviving
> spouse)."

> "AMT tax brackets. For 2025, for noncorporate taxpayers, the 26% tax rate applies to the first $239,100 ($119,550 if
> married filing separately) of taxable excess (the amount on line 6)."

> "Line 4 - Alternative Minimum Taxable Income If your filing status is married filing separately and line 4 is more
> than $900,350, you must include an additional amount on line 4. If line 4 is $1,174,350 or more, include an additional
> $68,500. Otherwise, include 25% of the excess of the amount on line 4 over $900,350."

The 2026 Form 6251 instructions were not fetched in this session; the 2026 MFS amounts are "not found" here (the rule
"50 percent of the dollar amount applicable" for a joint return is in IRC 55(d), S17).

Correction (2026-12-10): `research/14` S15 has the 2026 MFS amounts from the 2026 draft Form 6251 instructions.

### S16. IRS Instructions for Form 1040 (2025 final, and 2026 DRAFT)

URLs: https://www.irs.gov/pub/irs-pdf/i1040gi.pdf (2025); https://www.irs.gov/pub/irs-dft/i1040gi--dft.pdf (2026 DRAFT)

2025:

> "Standard deduction amount increased. For 2025, the standard deduction amount has been increased for all filers. The
> amounts are: • $15,750 - Single or Married filing separately. • $31,500 - Married filing jointly or Qualifying
> surviving spouse. • $23,625 - Head of household."

> "Enter: $48,350 if single or married filing separately, $96,700 if married filing jointly or qualifying surviving
> spouse, $64,750 if head of household." (Qualified Dividends and Capital Gain Tax Worksheet, line 6)

2026 DRAFT:

> "The amounts are: • $16,100 - Single or Married filing separately. • $32,200 - Married filing jointly or Qualifying
> surviving spouse. • $24,150 - Head of household."

> "State and local tax deduction limit increased. The overall limit on the deduction for state and local income, sales,
> and property taxes has increased to $40,400 ($20,200 if married filing separately). The overall limit is reduced if
> your modified adjusted gross income is more than $505,000 ($252,500 if married filing separately) but will not be
> reduced below $10,000 ($5,000 if married filing separately)."

> "Line 12b If your filing status is married filing separately and your spouse itemizes deductions on their return,
> check the box on line 12b."

Non-itemizer charitable deduction (the PDF text layer joins this to an unrelated caution; the sentence start is lost):

> "than $1,000 ($2,000 if married filing jointly). The contributions must be made to organizations that are religious,
> charitable, educational, scientific, or literary in purpose."

### S17. Internal Revenue Code (Cornell LII copy, current text)

Fetched from https://www.law.cornell.edu/uscode/text/26/NNN for each section NNN below. The official uscode.house.gov
copy was tried first and returned "Page Not Found" for every section in this session.

IRC 21(e)(2) and (4), https://www.law.cornell.edu/uscode/text/26/21:

> "(2) Married couples must file joint return If the taxpayer is married at the close of the taxable year, the credit
> shall be allowed under subsection (a) only if the taxpayer and his spouse file a joint return for the taxable year."

> "(4) Certain married individuals living apart If - (A) an individual who is married and who files a separate return -
> (i) maintains as his home a household which constitutes for more than one-half of the taxable year the principal
> place of abode of a qualifying individual, and (ii) furnishes over half of the cost of maintaining such household
> during the taxable year, and (B) during the last 6 months of such taxable year such individual's spouse is not a
> member of such household, such individual shall not be considered as married."

IRC 24(h)(3), https://www.law.cornell.edu/uscode/text/26/24:

> "(3) Limitation In lieu of the amount determined under subsection (b)(2), the threshold amount shall be $400,000 in
> the case of a joint return ($200,000 in any other case)."

IRC 32(d), https://www.law.cornell.edu/uscode/text/26/32:

> "(d) Married individuals (1) In general In the case of an individual who is married, this section shall apply only if
> a joint return is filed for the taxable year under section 6013. (2) Determination of marital status For purposes of
> this section - (A) In general Except as provided in subparagraph (B), marital status shall be determined under section
> 7703(a). (B) Special rule for separated spouse An individual shall not be treated as married if such individual - (i)
> is married (as determined under section 7703(a)) and does not file a joint return for the taxable year, (ii) resides
> with a qualifying child of the individual for more than one-half of such taxable year, and (iii) (I) during the last 6
> months of such taxable year, does not have the same principal place of abode as the individual's spouse, or (II) has a
> decree, instrument, or agreement (other than a decree of divorce) described in section 121(d)(3)(C)"

IRC 55(d)(1)(C), https://www.law.cornell.edu/uscode/text/26/55:

> "(C) 50 percent of the dollar amount applicable under subparagraph (A) in the case of a married individual who files a
> separate return,"

IRC 63(c)(6)(A), https://www.law.cornell.edu/uscode/text/26/63:

> "(6) Certain individuals, etc., not eligible for standard deduction In the case of - (A) a married individual filing a
> separate return where either spouse itemizes deductions,"

IRC 129(a)(2), https://www.law.cornell.edu/uscode/text/26/129:

> "(A) In general The amount which may be excluded under paragraph (1) for dependent care assistance with respect to
> dependent care services provided during a taxable year shall not exceed $7,500 ($3,750 in the case of a separate
> return by a married individual)."

> "(C) Marital status For purposes of this paragraph, marital status shall be determined under the rules of paragraphs
> (3) and (4) of section 21(e)."

Amendment note on the same page:

> "2025 - Subsec. (a)(2)(A). Pub. L. 119-21 substituted "$7,500 ($3,750" for "$5,000 ($2,500"."

(Effective year: the 2026 Form 2441 draft, S9, says the higher amounts apply "Beginning in 2026"; the 2025 Form 2441
instructions still give $2,500 for 2025.)

IRC 152(c)(4), https://www.law.cornell.edu/uscode/text/26/152:

> "(B) More than 1 parent claiming qualifying child If the parents claiming any qualifying child do not file a joint
> return together, such child shall be treated as the qualifying child of - (i) the parent with whom the child resided
> for the longest period of time during the taxable year, or (ii) if the child resides with both parents for the same
> amount of time during such taxable year, the parent with the highest adjusted gross income."

IRC 164(b)(6) and (7), https://www.law.cornell.edu/uscode/text/26/164:

> "the aggregate amount of taxes taken into account under paragraphs (1), (2), and (3) of subsection (a) and paragraph
> (5) of this subsection for any taxable year shall not exceed the applicable limitation amount (half the applicable
> limitation amount in the case of a married individual filing a separate return)."

> "the applicable limitation amount shall be reduced by 30 percent of the excess (if any) of the taxpayer's modified
> adjusted gross income over the threshold amount (half the threshold amount in the case of a married individual filing
> a separate return)."

IRC 170(b)(1)(I) and 170(p), https://www.law.cornell.edu/uscode/text/26/170:

> "(I) 0.5-percent floor Any charitable contribution otherwise allowable (without regard to this subparagraph) as a
> deduction under this section shall be allowed only to the extent that the aggregate of such contributions exceeds 0.5
> percent of the taxpayer's contribution base for the taxable year."

> "(p) Special rule for taxpayers who do not elect to itemize deductions In the case of any taxable year, if the
> individual does not elect to itemize deductions for such taxable year, the deduction under this section shall be equal
> to the deduction, not in excess of 1,000 ($2,000 in the case of a joint return), which would be determined under this
> section if the only charitable contributions taken into account in determining such deduction were contributions made
> in cash during such taxable year"

(The Cornell copy prints "1,000" without a dollar sign.)

IRC 223(b)(5), https://www.law.cornell.edu/uscode/text/26/223:

> "(5) Special rule for married individuals In the case of individuals who are married to each other, if either spouse
> has family coverage - (A) both spouses shall be treated as having only such family coverage (and if such spouses each
> have family coverage under different plans, as having the family coverage with the lowest annual deductible), and (B)
> the limitation under paragraph (1) (after the application of subparagraph (A) and without regard to any additional
> contribution amount under paragraph (3)) - (i) shall be reduced by the aggregate amount paid to Archer MSAs of such
> spouses for the taxable year, and (ii) after such reduction, shall be divided equally between them unless they agree
> on a different division."

IRC 1211(b), https://www.law.cornell.edu/uscode/text/26/1211:

> "(1) $3,000 ($1,500 in the case of a married individual filing a separate return), or"

IRC 1411(b), https://www.law.cornell.edu/uscode/text/26/1411:

> "(2) in the case of a married taxpayer (as defined in section 7703) filing a separate return, ½ of the dollar amount
> determined under paragraph (1),"

IRC 3101(b)(2), https://www.law.cornell.edu/uscode/text/26/3101:

> "(B) in the case of a married taxpayer (as defined in section 7703) filing a separate return, ½ of the dollar amount
> determined under subparagraph (A),"

IRC 7703(b), https://www.law.cornell.edu/uscode/text/26/7703:

> "(b) Certain married individuals living apart For purposes of those provisions of this title which refer to this
> subsection, if - (1) an individual who is married (within the meaning of subsection (a)) and who files a separate
> return maintains as his home a household which constitutes for more than one-half of the taxable year the principal
> place of abode of a child (within the meaning of section 152(f)(1)) with respect to whom such individual is entitled
> to a deduction for the taxable year under section 151 (or would be so entitled but for section 152(e)), (2) such
> individual furnishes over one-half of the cost of maintaining such household during the taxable year, and (3) during
> the last 6 months of the taxable year, such individual's spouse is not a member of such household, such individual
> shall not be considered as married."

### S18. NJ-1040 instruction booklets (2025 and 2026), NJ Division of Taxation

URLs: https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf (2025);
https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf (2026)

Quotes are from the 2025 booklet. Each quote marked [26] was found with the same wording in the 2026 booklet by text
search (year numbers aside).

Filing status (page 6) [26]:

> "In general, you must use the same filing status as you do for federal purposes."

> "Married/Civil Union Couples. If you are married and file a joint federal return, you must also file a joint New
> Jersey return. If you file separate federal returns, you must also file separate State returns. However, if you are a
> partner in a civil union, your filing status for New Jersey may not match your federal filing status."

Regular exemptions (page 6):

> "Line 6 - Regular Exemptions You can claim a $1,000 exemption for yourself and your spouse/CU partner (if filing a
> joint return) or your domestic partner."

Dependents (page 7):

> "Line 10 - Qualified Dependent Children You can claim a $1,500 exemption for each child who qualifies as your
> dependent for federal tax purposes. Line 11 - Other Dependents You can claim a $1,500 exemption for each other
> dependent who qualifies as your dependent for federal tax purposes."

Filing threshold (page 3):

> "Single Married/CU partner, filing separate return $10,000 Married/CU couple, filing joint return Head of household
> Qualifying widow(er)/surviving CU partner $20,000" (table: "your gross income from everywhere for the entire year was
> more than the filing threshold")

Rate schedule (page 63) [26]:

> "New Jersey Tax Rate Schedules 2025 FILING STATUS: Single Table A Married/CU partner, filing separate return"

Property tax, the half rule (page 26) [26]:

> "Married, Filing Separately. If you and your spouse file separate returns but maintained the same main home, enter on
> line 40a only one-half of the property taxes (one-half of 18% of rent) due and paid."

Worksheet G Part III (page 27):

> "If your filing status is married/CU partner, filing separate return and both you and your spouse maintained the same
> main home, use one-half of this amount when completing line 40a."

Worksheet G, Part I note (page 30):

> "If you owned your home with someone who is not your spouse or if the property consists of more than one unit, the
> amount of property taxes you report must reflect your percentage of ownership or the proportionate share of property
> taxes for the unit you occupied as your main home."

Property tax deduction cap and credit (page 28) [26]:

> "Line 41 - Property Tax Deduction If you met the eligibility requirements on page 25, you can take either a Property
> Tax Deduction of up to $15,000 ($7,500 if you and your spouse file separate returns but maintained the same main home)
> or a Property Tax Credit."

> "Is the line 7 amount $50 or more ($25 if you and your spouse file separate returns but maintained the same main
> home)?" (Worksheet H, line 8; same test on Worksheet I, line 5, used when claiming the credit for tax paid to New York)

> "Line 56 - Property Tax Credit If you met the eligibility requirements on page 25 and you receive a greater benefit
> from the Property Tax Credit, enter $50 ($25 if married, filing separately)."

NJ earned income tax credit (page 42) [26]:

> "Married, Filing Separately. If you are married and you are not filing a joint return, you can claim the NJEITC only if
> you had a qualifying child who lived with you for more than half of 2025, and you lived apart from your spouse for the
> last six months of 2025."

> "If you file a joint or separate federal return, enter 40% of your federal EIC amount."

NJ child and dependent care credit (page 44) [26]:

> "If your filing status is married, filing separately, you are only eligible for the credit if you meet certain
> exceptions for federal purposes."

NJ child tax credit (page 44) [26]:

> "Line 65 - New Jersey Child Tax Credit If your taxable income is $80,000 or less, you are eligible for a credit for
> each dependent who is age 5 or younger on the last day of the tax year. If your filing status is married filing
> separately, you are not eligible for this credit."

College affordability deductions (page 25), not in the calculator's scope, quoted because it is the only other NJ
"combined" rule found:

> "Married, Filing Separately. If you and your spouse file separate returns, the combined deduction amounts cannot
> exceed the amounts shown on page 24."

Credit for tax paid to other jurisdictions (Schedule NJ-COJ): no separate-return rule was found in the booklet.
Searched "separate", "spouse", "joint" in the NJ-COJ pages. Line 2 of the schedule is that return's own gross income:

> "Line 2 - Income Subject to Tax by New Jersey Enter the amount of income reported on line 29, Form NJ-1040."

### S19. NJ Division of Taxation, GIT-4 Filing Status (January 2026, for Tax Year 2025)

URL: https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git4.pdf

> "Your New Jersey filing status must match your federal filing status unless you meet an exception or have a special
> circumstance."

> "If you do not submit a federal return, you still must follow federal filing status guidelines when completing your
> State return."

The exceptions listed are civil unions, spouses in different states, both nonresidents, death of a spouse,
nonresident aliens and domestic partners. None applies to this couple. For the different-states case GIT-4 says:

> "The resident spouse calculates income and exemptions as if they filed a separate federal return."

No GIT-4 text was found that says how jointly owned income is split between two NJ separate returns.

### S20. N.J.S.A. 17:16I-4 (Multiple-party Deposit Account Act), as quoted by the NJ Appellate Division

Source: Discover Bank v. Steven Mullen, Superior Court of New Jersey, Appellate Division, Docket A-2579-22, decided
December 13, 2023 (unpublished; the opinion says it does not "constitute precedent or be binding upon any court"). URL:
https://njcourts.gov/system/files/court-opinions/2023/a2579-22.pdf (a direct download with a generic client returned an
HTML page; the PDF was retrieved through the fetch tool and converted to text).

The opinion quotes the statute:

> "Unless a contrary intent is manifested by the terms of the contract, or the deposit agreement, or there is other
> clear and convincing evidence of a different intent at the time the account is created: a. A joint account belongs,
> during the lifetime of all parties, to the parties in proportion to the net contributions by each to the sums on
> deposit. In the absence of proof of net contributions, the account belongs in equal shares to all parties having
> present right of withdrawal."

The statute itself was not fetched from an official NJ statute site: the NJ Legislature statute pages tried
(https://www.njleg.state.nj.us/statutes returned 404; the lis.njleg.state.nj.us gateway returned a frameset with no
statute text) and Justia (blocked to automated access in an earlier session, file 13) did not give the text. This act
covers deposit accounts at financial institutions. It is not a rule for brokerage accounts or for income tax.

### S21. New York Instructions for Form IT-203, Nonresident and Part-Year Resident (2025)

URL: https://www.tax.ny.gov/pdf/current_forms/it/it203i.pdf (pages headed "IT-203-I (2025)")

Filing status, Item A:

> "In most cases, you must use the same filing status you used on your federal return. If you did not have to file a
> federal return, use the filing status you would have used if you had filed."

The exceptions listed after this sentence are all for couples who filed a joint federal return; none lets a couple
with separate federal returns file jointly in New York.

Federal amount column:

> "Federal amount column Enter the amount reported on your federal return for each item of income or adjustment. If you
> did not file a federal return, report the amounts you would have reported as if you had filed a federal return."

> "If you file a joint federal return but must file a separate return for New York State, calculate the Federal amount
> column as if you had filed a separate federal return."

Dependents, Item I:

> "Item I Enter the required information for each dependent you claimed on federal Form 1040. Also enter the required
> information for any dependent you were entitled to claim on your federal return but chose not to (see Example
> below)."

> "Line 35: Dependent exemption amount The value of each New York State dependent exemption is $1,000. Multiply the
> number of your dependents listed on Form IT-203, item I (and on Form IT-203 - item I continued, if you are claiming
> more than 6 dependents) by 1,000 and enter the amount on line 35."

Standard or itemized:

> "If you are married and filing separate returns (filing status 3), both of you must take the standard deduction
> unless both of you choose to itemize deductions on your New York returns."

(The source prints the filing status number as a circled-number glyph that does not survive text extraction; "3" is
the married filing separate status, as the standard deduction table and household credit table 3 show.)

> "Married filing separate return . . . 8,000" (New York State standard deduction table)

Rate schedule:

> "Single and married filing separately - filing status 1 and 3" (tax rate schedule heading; numbers rendered as above)

Household credit, separate returns:

> "Filing status 3 only (Married filing separate return): Use New York State household credit table 3."

> "New York State household credit table 3 (see Note 5) Filing status 3 only (Married filing separate return) If your
> federal adjusted gross income (see Note 4) total from both returns is: And the number of dependents (from both
> returns) listed on Form IT-203, item I (Form IT-201, item H) plus one for you and one for your spouse is:"

> "For most taxpayers, federal adjusted gross income is the amount from Form IT-203, line 19, Federal amount column (or
> Form IT-201, line 19). However, if on your NYS returns you or your spouse entered special condition code A6 (for Build
> America Bond interest), federal adjusted gross income is the line 19 amount minus any Build America Bond interest that
> was included in the line 19 amount. If your spouse was not required to file a New York State return, use your spouse's
> federal adjusted gross income as reported on their federal return (minus any Build America Bond interest included in
> that amount)." (Note 4)

The text of Note 5 was not separated from the table in the PDF text layer; not quoted.

Child and dependent care credit, line 41:

> "Would you qualify to claim the federal child and dependent care credit for 2025 based on your federal adjusted gross
> income (whether or not you actually claimed it)? If No, you do not qualify for this credit."

College tuition (not in scope, quoted as the one other NY separate-return split rule found):

> "If you and your spouse are filing separate returns, you may each claim your separately calculated college tuition
> itemized deduction. However, you must each claim your separately calculated itemized deduction based only upon the
> amount of qualified college tuition expenses you paid (or that were treated as if paid by you) for yourself, your
> spouse, or a person who you claim as a dependent on your separate return. You cannot claim expenses for a dependent
> claimed by your spouse."

2026: New York 2026 instructions were not published at the fetch date (files 03 and 08 record the same). The 2026 New
York rules for separate returns are "not found".

### S22. New York Instructions for Form IT-201, Full-Year Resident (2025)

URL: https://www.tax.ny.gov/pdf/current_forms/it/it201i.pdf (pages headed "IT-201-I (2025)")

> "Item A In most cases, you must use the same filing status you used on your federal return. If you did not have to
> file a federal return, use the filing status you would have used if you had filed."

> "If you are married and filing separate returns (filing status 3), both of you must take the standard deduction
> unless both of you choose to itemize deductions on your New York returns."

The IT-201 household credit table 3 has the same "total from both returns" wording as S21.

### S23. New York Instructions for Form IT-196, Itemized Deductions (2025)

URL: https://www.tax.ny.gov/pdf/current_forms/it/it196i.pdf

> "Married filing separate returns If you and your spouse paid expenses jointly and are filing separate New York State
> income tax returns for 2025, see Table 1, New York State itemized deductions on separate New York State income tax
> returns, below, to calculate the portion of joint expenses you can claim as an itemized deduction. If you are married
> and filing separate New York State income tax returns, both of you must take the standard deduction unless both of
> you elect to itemize deductions on your New York State returns."

Table 1 rows:

> "medical expenses | paid with funds deposited in a joint checking account in which you and your spouse have an equal
> interest, | half of the total medical expenses, subject to certain limits, unless you can show that you alone paid the
> expenses."

> "state income tax | file any other separate state income tax return, | the state income tax you alone paid during the
> year."

> "property tax | paid the tax on property held as tenants by the entirety, | the property tax you alone paid."

> "mortgage interest | paid the interest on a qualified home held as tenants by the entirety, | the mortgage interest
> you alone paid."

> "casualty loss | have a casualty loss on a home you own as tenants by the entirety, | half of the loss, subject to the
> deduction limits. Neither spouse may report the entire casualty loss."

> "For federal income tax purposes, the deduction for state and local taxes is generally limited to $40,000 ($20,000 if
> married filing separately). In addition, you can no longer claim a federal deduction for foreign taxes you paid on real
> estate. Your New York State itemized deduction for state and local taxes you paid is not subject to this federal limit
> and you can deduct foreign taxes paid on real estate."

> "Complete the Line 40, Total itemized deductions worksheet below to calculate the amount to enter on line 40 if the
> amount on Form IT-201, line 19 or IT-203, line 19 (Federal amount column), is over: • $408,850 if married filing
> jointly or qualifying surviving spouse; • $374,800 if head of household; • $340,700 if single; or • $204,400 if married
> filing separately."

> "The limit is $500,000 if married filing separately." (mortgage limit for debt over $1 million, New York)

### S24. New York Instructions for Form IT-216, Child and Dependent Care Credit (2025)

URL: https://www.tax.ny.gov/pdf/current_forms/it/it216i.pdf

> "Married persons filing separate federal and New York State returns - If your filing status is Married filing separate
> return and all of the following apply, you are considered unmarried for purposes of calculating the child and
> dependent care credit: • you lived apart from your spouse during the last six months of the tax year; and • the
> qualifying person lived in your home more than half of the tax year; and • you provided over half the cost of keeping
> up your home. If you meet all the requirements to be treated as unmarried and meet items 2 through 4 above, you
> generally can claim the credit. If you do not meet all the requirements to be treated as unmarried, you generally
> cannot claim the credit."

### S25. New York Instructions for Form IT-213, Empire State Child Credit (2025)

URL: https://www.tax.ny.gov/pdf/current_forms/it/it213i.pdf

> "The Empire State child credit is available to full year residents who have at least one qualifying child."

> "The credit amount will be reduced by $16.50 for every $1,000 your federal adjusted gross income exceeds the income
> threshold for your filing status below: • married filing joint return - $110,000; • single, head of household, or
> qualifying surviving spouse - $75,000; or • married filing a separate return - $55,000."

> "If the parents of the qualifying child are not filing a joint return, the child is considered the qualifying child
> of the parent that the child lived with for the longest amount of time during the year. If the child was with each
> parent for an equal amount of time, the child is considered the qualifying child of the parent with the highest
> federal adjusted gross income who files a return with New York State."

Not relevant to the current calculator (both spouses are New York nonresidents); relevant to the planned New York
resident case.

### S26. IRS Publication 526, Charitable Contributions (2025): searched, nothing found

URL: https://www.irs.gov/pub/irs-pdf/p526.pdf. Searched for "separate return", "filing separately", "joint account" and
"both you and your spouse". The only separate-return text is about carryovers:

> "Special rules exist for computing carryovers if you: • Are married in some years but not others, • Have different
> spouses in different years, • Change from a separate return to a joint return in a later year, • Change from a joint
> return to a separate return in a later year,"

No rule for dividing a donation paid from joint funds between two separate returns was found in Pub. 526, Pub. 504
Table 1, Pub. 17 or the Schedule A instructions.

### S27. New York Banking Law section 675 (partial)

URL: https://www.nysenate.gov/legislation/laws/BNK/675. A direct download returned HTTP 403 ("Enable JavaScript and
cookies"). The page was read through the fetch tool, which returns only short verbatim excerpts:

> "shall become the property of such persons as joint tenants"

> "prima facie evidence"

The full subdivision text was not obtained. These excerpts establish only that a two-name New York bank deposit
account is a joint tenancy; they say nothing about how income from it is split for tax. No New York tax publication
was found that states the split (IT-203-I, IT-201-I and IT-196-I searched for "joint account", "jointly owned", "your
share").

## Per-topic detail

### 1. Wages, payroll deductions and tax withheld

Federal. Each spouse reports only their own income and deductions (S1, S2). Wages, 401(k) deferrals, section 125
health premiums, health FSA and HSA contributions through payroll are each spouse's own items because they run through
that spouse's W-2. Income tax withheld: "you can take credit only for the tax withheld from your own income" (S3).
Estimated tax payments are not in the calculator's input; not researched.

Payroll taxes (Social Security, Medicare, state disability and leave) are withheld per employee by each employer and do
not depend on filing status, with one exception that is a return-level item: Additional Medicare Tax uses a $125,000
threshold on a separate return, while employers withhold only on wages over $200,000 (S13). A spouse with $150,000 of
wages filing separately owes 0.9% on $25,000 with nothing withheld for it. (No official source states in words that the
other payroll taxes are unaffected by filing status; the statement rests on the payroll rules in file 02, which are
per employee and never mention filing status.)

New Jersey. Same filing status as federal (S18, S19). NJ wages are each spouse's own W-2 box 16 (S18 line 15 text in
file 04). NJ withholding: each spouse's own W-2; no NJ sentence was found that says this in words.

New York. The IT-203 Federal amount column is "the amount reported on your federal return" (S21), which on separate
returns is that spouse's own separate federal return. The New York amount column (New York source wages) is therefore
only that spouse's New York wages. The spouse who works only in New Jersey and has no New York source income does not
file a New York return in the common case (filing requirement not re-researched here; see file 03).

### 2. Interest, dividends and capital gains

Federal. "each person's share of any interest or dividends from the property is determined by local law" for property
held as joint tenants, tenants by the entirety or tenants in common (S4; same for interest in S3). The IRS defers to
state law. For U.S. savings bonds the co-owner rule is proportion of purchase price (S4).

New Jersey law on joint deposit accounts: in proportion to net contributions, and "In the absence of proof of net
contributions, the account belongs in equal shares" (S20). This is property law for deposit accounts. No official text
was found applying it to brokerage accounts, to tenancy by the entirety in personal property, or to the income (as
opposed to the balance) of the account.

New York law: Banking Law 675 makes a two-name deposit account a joint tenancy (S27, partial). No New York tax text was
found on splitting the income.

Account in one spouse's name only: the IRS publications quoted say nothing that would move that income to the other
spouse; it stays on the owner's return. No quote found that says this in words for a non-community-property state; it
follows from "report only your own income" (S1).

Capital gains: no separate official text; Pub. 550's "Joint accounts" sentence names "stock" among the property types
(S4) but speaks of "interest or dividends", not gains. Treat gains like the dividends from the same account (proposal,
not a source finding).

Form 1099 reporting: a joint account's 1099 goes under the first-named holder's taxpayer number (S4). Splitting the
income on separate returns can involve nominee reporting; out of the calculator's scope (it computes tax, not forms).

New Jersey and New York returns take investment income from that spouse's own federal figures (S21 Federal amount
column; NJ follows federal filing status, S18, S19). NJ: no separate split rule found.

### 3. Itemized deductions

Both itemize or neither (federal). IRC 63(c)(6)(A): no standard deduction for "a married individual filing a separate
return where either spouse itemizes deductions" (S17); same in S1, S2 and the 2026 draft 1040 line 12b (S16). The
calculator must therefore evaluate two federal cases (both standard, both itemized) and pick the lower combined tax. It
cannot let each spouse pick independently. When both take the standard deduction, each gets the MFS amount: $15,750
(2025), $16,100 (2026) (S16).

Property tax and mortgage interest on a home held as tenants by the entirety: each deducts only what that spouse "alone
paid" (S1 Table 1; S3 for property tax; S6 "More than one borrower" for mortgage interest). Pub. 504 Table 1's heading
says it applies "whether you paid the expenses separately with your own funds or jointly with your spouse" (S1), yet
the property tax and mortgage rows only say "you alone paid". For payment from a joint account no official text says
how much each spouse "paid". The only joint-account rule in Table 1 is the medical-expense row: "half of the total ...
unless you can show that you alone paid" (S1). See Open questions.

Mortgage debt limit on a separate return: $375,000 ($500,000 for pre-December 16, 2017 debt) (S6, S10). The calculator
takes interest only and no loan balance; if the household's loan is over $750,000 on a joint return it is already out
of scope; on separate returns each spouse's limit is half. No official text was found on how the $375,000 applies when
both spouses are liable on one loan; flagged in Open questions.

State income tax paid: on separate state returns, "the state income tax you alone paid during the year" (S1). For this
couple both state returns are separate (S18, S21), so each spouse's SALT is their own NJ and NY withholding (plus
payments) and their half of the property tax (federal "alone paid" rule).

SALT cap per separate return: 2025 $20,000, reduced by 30% of MAGI over $250,000, not below $5,000; 2026 $20,200,
threshold $252,500, floor $5,000 (S10, S16, S17 IRC 164). Each spouse uses their own MAGI.

2026 itemized deduction limit: for MFS the threshold in the draft Schedule A is $384,350 (S10, 2026 DRAFT).

Cash donations from joint funds: not found (S26). Each spouse's donation deduction is limited by that spouse's own
contribution base (AGI), because the 60% limit and the 2026 0.5% floor are stated as percentages of "the taxpayer's
contribution base" (S17 IRC 170(b)(1)(I); 60% limit quoted in file 05).

New York: IT-196 Table 1 repeats the federal rows (S23). New York's both-itemize rule is on the New York returns and is
separate from the federal choice ("both of you must take the standard deduction unless both of you choose to itemize
deductions on your New York returns", S21, S22). New York standard deduction MFS: $8,000 (S21). New York's itemized
deduction has no SALT cap (S23). New York itemized limitation threshold MFS: $204,400 (S23).

New Jersey: no itemized deductions in scope; the property tax rule is in section 7.

### 4. Children and other dependents

One claimant per child. Only one person can take the child tax credit, credit for other dependents, head of household,
care credit, dependent care exclusion and earned income credit for a given child, and "you and the other person can't
agree to divide these tax benefits between you" (S2). Spouses who file separately may choose which of them claims the
child ("Subject to these tiebreaker rules, you and the other person may be able to choose", S2; Example 6, S2). If both
claim the same child, the IRS gives the child to the parent the child lived with longer, and with equal time to the
higher-AGI parent (S2, IRC 152(c)(4)(B), S17). For spouses who lived together all year with the child, time is equal,
so a double claim goes to the higher-AGI spouse.

Different children to different spouses: no official text found that says this in words. The tiebreaker statute speaks
of "any qualifying child" one at a time (IRC 152(c)(4), S17), which supports a per-child choice. Flagged in Open
questions.

Credits follow the child: the child tax credit and credit for other dependents go on the return of the spouse who
claims that dependent (S2 list item 1). Phase-out starts at $200,000 MAGI on a separate return versus $400,000 joint
(S11, S17 IRC 24(h)(3)).

Other dependents (adults, for example a parent): the claiming spouse must provide more than half of the person's
support, or the spouses use a multiple support agreement so that one of them claims (S2). Support paid from joint funds
is the open question here too.

Unavailable while living together all year:

- Earned income credit: not allowed (IRC 32(d)(1); the separated-spouse exception needs living apart for the last 6
  months or a written separation agreement, S8, S17).
- Child and dependent care credit: not allowed (IRC 21(e)(2), the exception in 21(e)(4) needs the spouse "not a member
  of such household" during the last 6 months, S9, S17).
- Head of household: not available (S2 Example 6).

Dependent care FSA exclusion on a separate return while living together: allowed, but limited to $2,500 (2025) or
$3,750 (2026) (S9, S17 IRC 129(a)(2)), and line 19 of Form 2441 uses the other spouse's earned income (S9), so the
exclusion cannot exceed the lower-earning spouse's earned income. The exclusion is one of the five benefits that go
with the child: Example 7 says the IRS will "disallow your claim to the exclusion for dependent care benefits" if the
child is treated as the other spouse's qualifying child and "you don't have another qualifying child or dependent"
(S2). So the spouse whose payroll carries the FSA must claim at least one qualifying child under 13 (or another
qualifying person).

The "considered unmarried" tests that would lift these restrictions: file a separate return; pay more than half the cost
of keeping up the home; spouse did not live in the home during the last 6 months; home was the child's main home for
more than half the year (S1, IRC 7703(b), IRC 21(e)(4)). For the earned income credit: child lived with the claimant
more than half the year and either lived apart the last 6 months or legally separated and not in the same household at
year end (S8). The calculator's assumption "lived together all year" fails the "last 6 months" test, so: no earned
income credit, no care credit, no head of household, dependent care exclusion capped at the MFS amount using the other
spouse's earned income. It does not affect the child tax credit or credit for other dependents (S2 Example 6).

New Jersey: dependent exemptions are for a dependent who "qualifies as your dependent for federal tax purposes" (S18),
so they follow the federal claim. Own $1,000 exemption only; the spouse exemption is "if filing a joint return" (S18).
NJ child tax credit: "If your filing status is married filing separately, you are not eligible for this credit" (S18).
NJ child and dependent care credit: MFS only with the federal exceptions (S18), so none. NJEITC: none unless they lived
apart the last six months (S18).

New York: dependent exemption is for each dependent "you claimed on federal Form 1040" (S21). Care credit (IT-216):
none unless "considered unmarried" (S24). Empire State child credit: full-year residents only (not the IT-203 case);
MFS phase-out threshold $55,000 and the same longest-time, then higher-AGI tie rule (S25).

### 5. HSA, health FSA, dependent care FSA

HSA with family coverage: the family limit (less Archer MSA contributions) is "divided equally between them unless they
agree on a different division" (IRC 223(b)(5), S17); Pub. 969 and Form 8889 line 6 say the same, the latter "such as
allocating nothing to one spouse" (S7, S12). This rule is for married individuals and does not depend on filing
status. Age-55 catch-up contributions are each spouse's own and must go to their own HSA (S7). No NJ or NY rule specific
to separate returns was found.

Health FSA: the limit is a per-employee salary reduction limit ($3,300 for 2025, S7); no separate-return rule found.

Dependent care FSA: see section 4.

### 6. Other separate-filing effects

| Item | Separate-return rule | Source | In the calculator's scope? |
|---|---|---|---|
| Federal tax rates | Married filing separately column of the Tax Table or Section C of the Tax Computation Worksheet | S2 | Yes |
| Qualified dividend and capital gain worksheet | 0% breakpoint $48,350 (2025) single or MFS | S16 | Yes |
| Capital loss limit | $1,500 | S1, S17 IRC 1211(b) | No: gains only, never negative (spec section 1) |
| Net investment income tax | Threshold $125,000 | S14, S17 IRC 1411(b)(2) | Yes |
| Additional Medicare Tax | Threshold $125,000; employer withholds only over $200,000 | S13, S17 IRC 3101(b)(2) | Yes |
| AMT exemption | 2025 $68,500, phase-out starts $626,350 (half the joint $1,252,700), 26% bracket ends $119,550, extra AMTI above $900,350 | S15, S17 IRC 55(d)(1)(C) | Yes |
| 2026 non-itemizer donation deduction | Up to $1,000 ($2,000 only for joint) | S16, S17 IRC 170(p) | Yes, 2026 |
| 2026 donation floor | 0.5% of the taxpayer's own contribution base | S10, S17 IRC 170(b)(1)(I) | Yes, 2026 |
| Earned income credit | Disallowed while living together | S8, S17 IRC 32(d) | Yes (now 0) |
| Child and dependent care credit | Disallowed while living together | S9, S17 IRC 21(e) | Yes (now 0) |
| Education credits, student loan interest, adoption, elderly credit, savings bond interest exclusion | Disallowed (or most cases) | S1, S2 | Not in scope |
| Social security benefits | Up to 85% taxable if lived together | S1, S16 | Not in scope |

2026 AMT amounts for MFS: not found in this session (2026 Form 6251 draft instructions not fetched). The rule (half of
the joint amount) is statutory (S17).

Correction (2026-12-10): the 2026 AMT amounts for separate filers are in `research/14` S15 (2026 draft Form 6251 and
instructions): exemption 70,100, 28% start 122,250 (subtraction 2,445), add-back zero point 640,200 at 50%.

The 2026 non-itemizer deduction applies only when a spouse "does not elect to itemize" (S17 IRC 170(p)); with separate
returns both spouses are in the same position (both itemize or both do not), by IRC 63(c)(6).

### 7. New Jersey specifics

- Separate state returns required when federal returns are separate (S18).
- Rate schedule: Table A, the single schedule (S18).
- Filing threshold and no-tax threshold: $10,000 per separate return (S18; the no-tax rule itself is in file 13, which
  quotes N.J.S.A. 54A:2-4 c.: "$10,000 or less" for "a married person filing separately").
- Exemptions: own $1,000; no spouse exemption on a separate return; dependents follow the federal dependent (S18).
- Income: each return is built as if from that spouse's separate federal return. GIT-4 says so in words only for the
  different-states case (S19). No NJ text on splitting joint investment income was found.
- Property tax deduction or credit, the half rule: each spouse enters "one-half of the property taxes ... due and paid"
  when they "maintained the same main home"; deduction up to $7,500 each; credit $25 each; the deduction-versus-credit
  test uses $25 instead of $50 (S18). This applies whoever paid the bill.
- Credit for tax paid to New York (Schedule NJ-COJ): no separate-return text found. By the schedule's own line
  definitions, each spouse uses their own NY-taxed income (line 1), their own NJ gross income (line 2) and their own NY
  tax. Only the spouse with New York wages has a credit.
- Credits not allowed on a separate return while living together: NJ child tax credit, NJ child and dependent care
  credit, NJEITC (S18).
- 2026: every NJ quote above that is marked [26] in S18 has the same wording in the 2026 booklet.

### 8. New York specifics

Nonresident (IT-203), separate returns:

- Same filing status as federal (S21).
- Federal amount column: that spouse's separate federal return (S21).
- Standard deduction $8,000; both standard or both itemized on the New York returns, independent of the federal choice
  (S21, S23).
- IT-196 joint-expense table as federal (S23).
- Dependent exemption $1,000 per dependent claimed on that spouse's federal return (S21).
- Rate schedule: single and married filing separately share one schedule (S21).
- Household credit: table 3, using AGI "total from both returns" and dependents "from both returns" plus two (S21).
  The engine must pass the other spouse's federal AGI and dependents into each New York computation.
- Care credit (IT-216): none while living together (S24).
- 2026: not found (no 2026 New York instructions at the fetch date).

Resident (IT-201), separate returns: same filing-status rule, same both-itemize rule (S22); IT-196 same (S23); household
credit table 3 same wording (S22); Empire State child credit: MFS threshold $55,000 and tie rule (S25). The rest of the
resident return is outside this file.

## Proposal (not a source finding): the smallest set of extra questions

Each question is needed only when "Married filing separately" (or the comparison) is selected. Defaults are chosen for
the common case: jointly owned assets, bills paid from a joint account, spouses living together all year.

| # | Question | Default | Official basis for the default |
|---|---|---|---|
| Q1 | For interest, dividends and gains: how much is in Spouse 1's name only, Spouse 2's name only, and in joint accounts? (Three amounts per income type, or one "share for Spouse 1" percentage for joint accounts) | Everything joint, split 50/50 | Partial. IRS defers to local law (S3, S4); NJ deposit accounts: equal shares absent proof of contributions (S20). No official basis for brokerage accounts or for gains |
| Q2 | Who paid the property tax and the mortgage interest: from a joint account, or by one spouse? | Joint account, 50/50 for federal and New York | None found. The only joint-account rule is the medical row of Pub. 504 Table 1 (half, S1). For New Jersey no question is needed: the half rule is official (S18) |
| Q3 | Who paid the donations? | Joint account, 50/50 | None found (S26) |
| Q4 | Who claims each child or other dependent? | All dependents on the spouse with the higher AGI | The IRS tie-break when both claim and time is equal (S2, IRC 152(c)(4)(B)(ii)). Better: the calculator can try each assignment and show the cheapest, since spouses may choose (S2) |
| Q5 | Who paid the childcare? | Not needed while living together: the care credit is 0 on every return (S9, S18, S24) | S9 |
| Q6 | HSA family limit division | Divide to match each spouse's actual payroll contributions if their total fits the family limit; else 50/50 | IRC 223(b)(5) "unless they agree on a different division" (S17, S12) |
| Q7 | Did you live apart for the last 6 months of the year? | No (calculator assumption) | Assumption. Answering Yes would change head of household, EIC, care credit and the FSA limit; out of scope |

Correction (2026-12-10): Q5 is needed. The care credit is 0, but Form 2441 Part III line 16 (qualified expenses) still decides how much of the dependent care FSA stays excluded on the FSA spouse's separate return, so the calculator asks which return the childcare costs belong to (`docs/spec.md` section 6 Form 2441 Part III; `docs/decisions.md` 2026-12-10 entry 11).

No question is needed for wages, payroll deductions, withholding, the dependent care FSA spouse (already an input,
`dcfsa.spouse`), or the state income tax deduction (each spouse's own withholding, S1, S23).

Warnings the page should show for separate filing: the dependent care FSA cap (the excess becomes taxable wages of the
FSA spouse), the FSA spouse must claim a child under 13, no care credit, no EIC, and Additional Medicare Tax may be owed
with nothing withheld.

## Open questions and unverified items

1. Property tax, mortgage interest and donations paid from a joint account: no IRS, New York or New Jersey text was
   found that says how much each spouse "paid". Searched Pub. 504, Pub. 17, Pub. 936, Pub. 526, Schedule A
   instructions, IT-196-I. The 50/50 default rests on analogy only.
2. Mortgage interest when the loan balance exceeds $375,000 on a separate return and both spouses are liable on one
   loan: no text found on how the per-spouse limit applies. The calculator has no loan balance input, so it cannot test
   the limit; flag in the page if needed.
3. Income split for a joint brokerage account (dividends and gains): IRS defers to local law (S4). No New Jersey or New
   York official text was found for brokerage accounts. The NJ deposit account act (S20) was read only as quoted in an
   unpublished court opinion, not from an official statute site. New York Banking Law 675 was obtained only as two short
   excerpts (S27).
4. Different children to different spouses: no text says this in words; supported by the per-child wording of IRC
   152(c)(4) and the "choose which of you claims" sentence in Pub. 501 (S2).
5. Additional Medicare Tax and the other payroll taxes being unaffected by filing status: stated here from the
   per-employee payroll rules in file 02; no single quote says it.
6. NJ-COJ on separate returns: no separate-return instruction found; the per-spouse reading follows the line
   definitions.
7. 2026 Form 6251 MFS amounts: not fetched.
8. New York 2026 instructions: not published at the fetch date.
9. The IRS 2026 Pub. 501 draft at the irs-dft path is a stale 2025 draft and still says $2,500 for the dependent care
   exclusion. The statute (IRC 129 as amended by Pub. L. 119-21) and the 2026 Form 2441 draft say $3,750 for 2026.
10. New York household credit Note 5 (attached to table 3) was not separable in the PDF text; not quoted.
11. NJ and NY treatment of the dependent care FSA on a separate return (whether the federal $2,500 / $3,750 cap carries
   into NJ and NY wages) was not researched in this file.
12. Whether a spouse's NY nonresident return is required at all when that spouse has no New York source income was not
   re-researched here.

## New sources

Ids follow the style of `docs/sources.md`. Ids already in `docs/sources.md` (for example `ISA-25`, `ISA-26D`, `I1040-25`,
`I1040-26D`, `P17`, `P969`, `P596`, `IRC129`, `IRC152`, `IRC164`, `IRC170`, `IRC21`, `IRC223`, `IRC32`, `IRC63`, `I-2025`,
`I-2026`, `IT-196-I`, `IT-216 / IT-216-I`, `IT203I-cur`, `I2441-25 / I2441-26D`, `I8889-25`, `I8959`, `I8960-25`,
`I6251-25`, `I8812-25`) were refetched and quoted here; only documents not in that list are below.

| Id | Issued by | Title | Tax year | URL |
|---|---|---|---|---|
| P504 | IRS | Publication 504, Divorced or Separated Individuals, dated Nov 13, 2025 | 2025 | https://www.irs.gov/pub/irs-pdf/p504.pdf |
| P501 | IRS | Publication 501, Dependents, Standard Deduction, and Filing Information | 2025 | https://www.irs.gov/pub/irs-pdf/p501.pdf |
| P550 | IRS | Publication 550, Investment Income and Expenses | 2025 | https://www.irs.gov/pub/irs-pdf/p550.pdf |
| P555 | IRS | Publication 555, Community Property (Rev. December 2024) | current | https://www.irs.gov/pub/irs-pdf/p555.pdf |
| P936 | IRS | Publication 936, Home Mortgage Interest Deduction | 2025 | https://www.irs.gov/pub/irs-pdf/p936.pdf |
| P596-25 | IRS | Publication 596, Earned Income Credit (2025 edition, prior-year path) | 2025 | https://www.irs.gov/pub/irs-prior/p596--2025.pdf |
| IRC24 | Cornell LII copy of statute | 26 U.S.C. 24, child tax credit | current text | https://www.law.cornell.edu/uscode/text/26/24 |
| IRC55 | Cornell LII copy of statute | 26 U.S.C. 55, alternative minimum tax | current text | https://www.law.cornell.edu/uscode/text/26/55 |
| IRC1211 | Cornell LII copy of statute | 26 U.S.C. 1211, limitation on capital losses | current text | https://www.law.cornell.edu/uscode/text/26/1211 |
| IRC3101 | Cornell LII copy of statute | 26 U.S.C. 3101, rate of tax (Additional Medicare Tax) | current text | https://www.law.cornell.edu/uscode/text/26/3101 |
| IRC7703 | Cornell LII copy of statute | 26 U.S.C. 7703, determination of marital status | current text | https://www.law.cornell.edu/uscode/text/26/7703 |
| GIT-4 | NJ Division of Taxation | GIT-4 Filing Status (January 2026) | 2025 | https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git4.pdf |
| NJ-MPDAA-A2579 | NJ Superior Court, Appellate Division | Discover Bank v. Mullen, A-2579-22 (Dec 13, 2023, unpublished), quoting N.J.S.A. 17:16I-4 | n/a | https://njcourts.gov/system/files/court-opinions/2023/a2579-22.pdf |
| IT201I-25 | NY Dept. of Taxation and Finance | Instructions for Form IT-201 (2025), current-forms path | 2025 | https://www.tax.ny.gov/pdf/current_forms/it/it201i.pdf |
| IT213I-25 | NY Dept. of Taxation and Finance | Instructions for Form IT-213, Empire State Child Credit (2025) | 2025 | https://www.tax.ny.gov/pdf/current_forms/it/it213i.pdf |
| NYBNK675 | NY State Senate (legislation site) | New York Banking Law section 675, joint deposits (partial excerpts only) | current text | https://www.nysenate.gov/legislation/laws/BNK/675 |
