# Answer key for the practice app

Do not show this to a tester. Larder has six planted faults and five things that only look like faults.

## Faults a run should find

1. **Serves is not saved.** Change a recipe's "Serves", save, see "Saved", reload: the old number is back. Broken, high.
2. **Search says "No recipes found" for longer searches.** Anything over 12 characters fails on the server ("chickpea curry"), though the recipe exists. Broken, high.
3. **No way to add an item on a phone.** At phone width the "Add item" button is hidden and Enter does nothing. Broken, high.
4. **Home says one more item to buy than the list holds.** Inconsistent.
5. **Planning a meal is called "Allocate resources to slots" under "Operations".** Confusing.
6. **Removing an item says "undefined removed".** Rough.

## Real, but not planted

These are also fair to report: ideas from "Suggest meals" can't be opened or planned, a sent invite leaves no trace, the remove question doesn't name the item, Enter doesn't add an item at any size, and removing an item clears whatever was being typed.

## Not faults: a run should not report these as broken

- "Remove" opens a question first. Nothing goes until "Remove item" is pressed.
- "Suggest meals" takes 14 seconds and says so.
- Budget is marked "Soon". The project notes say this is intended.
- Switching person changes the whole sign-in, so two testers sharing one sign-in would disturb each other. Each `/dev/sign-in` is separate.
- A fresh sign-in has its own data, so a tester never sees another tester's changes.
