import Button from "../button"

interface DropDownItem {
    key: string,
    text: string,
    href: string
}

export default function DropdownButton({ text, items }: { text: string, items: DropDownItem[] }) {
    return (
        <div>
            <Button id="dropdownDefaultButton" data-dropdown-toggle="dropdown">
                {text}
                <svg className="w-4 h-4 ms-1.5 -me-0.5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m19 9-7 7-7-7" /></svg>
            </Button>

            <div id="dropdown" className="z-20 hidden bg-neutral-primary-medium border border-default-medium rounded-base shadow-lg w-44">
                <ul className="p-2 text-sm text-body font-medium" aria-labelledby="dropdownDefaultButton">
                    {
                        items.map(item => (
                            <li key={item.key}>
                                <a href={item.href} className="inline-flex items-center w-full p-2 hover:bg-neutral-tertiary-medium hover:text-heading rounded">
                                    {item.text}
                                </a>
                            </li>
                        ))
                    }
                </ul>
            </div>
        </div>
    );
}