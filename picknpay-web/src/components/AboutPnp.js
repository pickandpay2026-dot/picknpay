export default function AboutPnp() {
  const pillars = [
    {
      number: "01",
      title: "Shop local",
      description:
        "Shop with nearby merchants and find the essentials you need.",
    },
    {
      number: "02",
      title: "Find services",
      description:
        "Book local help for repairs, cleaning, beauty, and daily tasks.",
    },
    {
      number: "03",
      title: "Choose convenience",
      description:
        "Choose delivery or pickup when it is offered by a local business.",
    },
  ];

  return (
    <section
      id="about"
      className="border-t border-border bg-pearl/85 px-3 py-8 backdrop-blur-sm sm:px-6 sm:py-12"
    >
      <div className="mx-auto max-w-6xl">
        {/* Intro */}
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand sm:text-sm">
            About PicknPay
          </p>

          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-4xl">
            Local finds, everyday needs, in one place.
          </h2>

          <p className="mt-3 text-sm leading-6 text-muted sm:text-base sm:leading-7">
            PicknPay brings nearby merchants and service providers together.
            Browse local options, order everyday items, and arrange delivery
            or pickup with the businesses that offer it.
          </p>
        </div>

        {/* Three reasons to use PicknPay */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {pillars.map((pillar) => (
            <article
              key={pillar.number}
              className="rounded-lg border border-border bg-surface p-4 sm:p-5"
            >
              <span className="text-xs font-bold text-brand">
                {pillar.number}
              </span>

              <h3 className="mt-2 text-base font-bold text-ink sm:text-lg">
                {pillar.title}
              </h3>

              <p className="mt-2 text-sm leading-5 text-muted">
                {pillar.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
