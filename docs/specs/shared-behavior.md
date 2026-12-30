## Shared record behavior

Forms show required fields, inline validation and duplicate errors, a primary save action, and cancel behavior. Saving closes the form and refreshes the source view. Cancel does not save.

Add and edit forms cover organizations, contacts, deals, and activities. Changing a deal organization clears an incompatible main-contact choice.

Every organization, contact, deal, and activity shows who added it and who last changed it. Those identities come from the signed-in user verified by the backend, not from values supplied by the browser.

Every delete action opens a confirmation dialog that names the record and lists exact blocking records. Blocking records disable or remove the destructive action. No delete operation cascades.

Tables use search and sorting. They may paginate or scroll; no fixed page size is required.
