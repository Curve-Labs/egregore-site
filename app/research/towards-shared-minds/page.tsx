import { getPublicationMetadata } from "@/lib/publications";
import { EssayShell } from "@/components/research/EssayShell";
import { GraphLink } from "@/components/research/GraphLink";

export const metadata = getPublicationMetadata("towards-shared-minds");

export default function TowardsSharedMindsPage() {
  return (
    <EssayShell
      slug="towards-shared-minds"
      epigraph={{
        quote:
          "Magical times are upon us. Yet it somehow feels atomised. Everyone with their workflows, their agents, their terminals turning natural language into unprecedented capabilities, yet all they can share is stories of their single-player adventures.",
        cite: "Cem Dagdelen, Feb 2026",
      }}
    >
      <p className="lead">Our visceral rebellion against this status quo led us to Egregore.</p>

      <p>
        What started as an AI-native OS for our lab quickly turned into an internal obsession.
        Shortly after, we knew this was what we needed to build &mdash; and build it through it.
      </p>

      <p>
        We are excited to share what culminated since then and some thoughts on why we think this
        matters for the present-future and a few mental models which we developed to think about
        this paradigm.
      </p>

      <p>
        As Alan Kay put it, &ldquo;the computer is an instrument whose music is ideas&rdquo; &mdash;
        and the interface determines which ideas are playable. The terminal makes AI composable in a
        way no other interface does. Egregore turns running AI in your terminal into a multiplayer
        experience by using a shared memory system and specific commands which facilitate
        coordination workflows. This base capability has a few key implications:
      </p>

      <ul>
        <li>context generation becomes a byproduct of organizational flows</li>
        <li>
          workspace and coordination space are unified in the most AI-native form factor, massively
          reducing switching and transaction costs
        </li>
        <li>
          organizational learning and adaptability which yields emergent capabilities downstream of
          needs
        </li>
      </ul>

      <hr className="eg-section-rule" />

      <section id="mental-models">
        <h2>Mental Models</h2>

        <p>
          Since this is all genuinely new territory, let me share a few mental models for those who
          want to experiment with this. First off, Egregore is a relational context engine which
          proactively engages with your processes. Let it ask questions &mdash; presets for user
          responses are contextually generated but typing (or even better, speaking) your response
          will always yield better results.
        </p>

        <p>
          I refer to this as <GraphLink slug="context-gardening">context gardening</GraphLink> (as
          opposed to engineering): the overhead approaches zero as context surfaces are pegged to
          the edges of the organization, and these edges multiply as the organization interacts.
        </p>

        <p>
          Second, Egregore lives and operates on your file system. Make sure you sandbox the
          specific repositories you want to share with fellow egregorians. It is the living
          infrastructure of your group. Both its body and its soul will change through use. Lean
          into this and find ways to inscribe yourselves into the substrate for enhanced
          bi-directional sensing.
        </p>

        <p>
          Egregore uses commands like <code>/activity</code>, <code>/handoff</code>,{" "}
          <code>/save</code> and <code>/reflect</code> to crystallize specific workflows to reduce
          cognitive load (both tokens and neuroelectric) of coordinated work. They are heteronoetic
          schelling points &mdash; crystallized for speed and cohesion, but designed to be mutated
          and composed for variety and evolution.
        </p>
      </section>

      <hr className="eg-section-rule" />

      <section id="beyond-single-player">
        <h2>Beyond Single-Player</h2>

        <p>
          AI massively empowers solo users, however, it is clear to us &mdash; after a month
          building Egregore with Egregore &mdash; that groups who share context and frontier
          capabilities will be the most significant force in AI-native production. Today&rsquo;s AI
          discourse overfits everything to its priors debating whether your company is a file system
          or not, while the consequences of this for AI-induced organizational cybernetics are much
          wider.
        </p>

        <p>
          Beyond the determinacy of enterprise or startup logic, such pluri-cognitive substrate
          could have profound political impact by facilitating social choice aggregation with
          unprecedented granularity, constituting very credible evolutive routes for
          &ldquo;democracy&rdquo;. Egregoric substrates could become primary media through which
          open-source agentic capabilities are ported and shared, selected through generations of
          experimentation. The path that Hugging Face charted for OS models will be extended to
          agentic development and learning by Egregore. With radical generalizability,
          solo-entrepreneurs with many-agents can use their Egregores as a compounding memory and
          coordination surface utilising the cutting edge practices from the community.
        </p>

        <p>
          Egregore is an organizational substrate of co-learning and selection &mdash; an environment
          whose primary output isn&rsquo;t decisions or products but an expanding variety of
          possible configurations, coordination patterns, and capabilities. The wider the gene pool
          such organizational space maintains, the more of the future it can metabolise.
        </p>
      </section>

      <hr className="eg-section-rule" />

      <section id="sobriety">
        <h2>A Note of Sobriety</h2>

        <p>
          Having said that, it is worth microdosing a bit of sobriety along with the utopian
          delirium. Egregore works best with daily organic usage across work and research contexts.
          The ability to work with frontier models in the terminal through long sessions is still a
          cost to budget carefully, though both model pricing and Egregore optimizations continue to
          improve rapidly.
        </p>

        <p>
          Besides the costs, the other challenge we should face is cognitive security. AI is already
          a pitch-dark forest, with adversarial techniques popping up as fast as new capabilities.
          As interfacing with AI becomes a collective enterprise, the attack surface increases
          together with the network effects. This is something we need to engage with proactively,
          hopefully as a community of builders.
        </p>
      </section>

      <hr className="eg-section-rule" />

      <section id="origin">
        <h2>Origin Story</h2>

        <p>
          Before Egregore had a name, Oguzhan (Oz) and I had been experimenting for almost a year
          with dynamic memory structures and emergent ontologies. Things we built somehow lacked a
          critical piece, which was hard to see at first. At some point we decided to radically
          recalibrate &mdash; to stop thinking about product, and to remodel how we think and work
          from scratch, without overly attaching to any form factor. Simply play &ndash; together.
        </p>

        <p>
          A few days later, at a cafe in Kreuzberg, we were deploying our AI-native &ldquo;lab
          OS&rdquo;, unsure where it would take us. Within a week we were exchanging handoffs every
          day, asking for context across workstreams, logging research. The magic hit fast. Every
          time we did something outside of Egregore we started questioning why &mdash; why pass on
          the opportunity to generate collective context?
        </p>

        <p>
          What followed was an insanely animated month for me, Oguzhan (Oz) and the Curve Labs team,
          obsessively dogfooding and shipping features. We can&rsquo;t wait to finally push this
          out, whether that means validating our visions or delusions.
        </p>

        <p className="closing-line">Til next time.</p>
      </section>
    </EssayShell>
  );
}
