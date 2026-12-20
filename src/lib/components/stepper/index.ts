// Stepper family — vendored-adapted from more-shadcn-svelte (upstream
// kevwpl/more-shadcn-svelte, MIT — copy-in ownership). Two layers:
//   Wizard     — the declarative arch component (steps prop + content snippet)
//   Root/Item/… — the composition primitives for custom rails
import Root from './stepper.svelte';
import Item from './stepper-item.svelte';
import Trigger from './stepper-trigger.svelte';
import Indicator from './stepper-indicator.svelte';
import Separator from './stepper-separator.svelte';
import Title from './stepper-title.svelte';
import Description from './stepper-description.svelte';
import Wizard from './stepper-wizard.svelte';

export {
	Root,
	Item,
	Trigger,
	Indicator,
	Separator,
	Title,
	Description,
	Wizard,
	Root as Stepper,
	Item as StepperItem,
	Trigger as StepperTrigger,
	Indicator as StepperIndicator,
	Separator as StepperSeparator,
	Title as StepperTitle,
	Description as StepperDescription,
	Wizard as StepperWizard
};
export type { StepperStepDefinition, StepperWizardProps } from './stepper-wizard.svelte';
