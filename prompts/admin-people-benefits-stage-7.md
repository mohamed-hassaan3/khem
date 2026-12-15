# Stage 7 — Campaign audience

Part of `prompts/admin-people-and-benefits.md`. Owner (2026-12-16): "go, but I
need an option to send to everybody who bought or signed up" — for new
perfumes, offers and a new boutique.

## What changed

- **0108** (applied to production 2026-12-16): `campaigns."audienceGroup"`
  (checked list) + `campaign_in_group()`; `campaign_audience_all()` is 0081's
  body with one predicate on the newsletter and customers sources. A group
  only narrows; named people are added on top, not narrowed. Language rule,
  one letter per address and suppressions unchanged. Tested in a rolled-back
  transaction first.
- Audience screen (`CampaignDispatch.tsx`): four choices — **Everyone who
  bought or signed up (recommended)**, Newsletter list only, Customers and
  account holders only, Only the people I name — plus "Narrow to a group",
  a live reach line, and a note that each campaign is one language.
- New campaigns start on "Everyone who bought or signed up".
- `PeoplePicker` + `searchPeopleForCampaign`: add named people by searching
  People (typing an address still works).
- Wording: Newsletter / Customers & accounts, People → Invitations.

## Tested

Rolled-back DB test: everyone = 8 EN + 2 AR; groups behave as designed; code-only
people never reached. Live UI with a throwaway draft: default Everyone → 8;
group "Account, no order" → 4; search "menna" → both addresses. Draft deleted
by id; 0 campaigns, 0 sends.
