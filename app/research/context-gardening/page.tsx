import { getPublicationMetadata } from "@/lib/publications";
import { EssayShell } from "@/components/research/EssayShell";
import { GraphLink } from "@/components/research/GraphLink";
import { EntropyTendingFigure, LoopMetabolismFigure } from "@/components/research/KineticFigures";

export const metadata = getPublicationMetadata("context-gardening");

export default function ContextGardeningPage() {
  return (
    <EssayShell
      slug="context-gardening"
      epigraph={{
        quote:
          "If you do not expect the unexpected you will not find it, for it is not to be reached by search or trail.",
        cite: "Heraclitus, Fragment 18",
      }}
    >
      <p className="lead">Understanding gathers in the margins of doing.</p>

      <p>
        A hesitation scribbled after a conversation, an objection raised halfway through a build, a
        hunch that refuses to fit the current plan. None of these announce their value when they
        arrive. Sense-making comes later, under contingency, when an unforeseen situation bends the
        light across what was already sitting there. What precedes it is simpler, yet harder: a mind
        staying awake inside its own work, opinionated, critical, continually exposing new surfaces
        before anyone knows what those surfaces will hold.
      </p>

      <p>
        Working alongside intelligent machines has immanentized this dynamic. With every new medium,
        the first reflex is to reach for systematic mastery. Hence we engineer: specify the target,
        design a pipeline, optimize retrieval, pack the ideal context window ahead of time. For
        closed problems with stable boundaries, engineering works. Open thinking resists ontologies
        of control.
      </p>

      <p>What remains is a quieter, more generative discipline:</p>
      <p className="pivot">Context gardening.</p>

      <hr className="eg-section-rule" />

      <section id="the-loop">
        <h2>The Loop</h2>

        <p>
          To garden context is to stop treating memory as a static supply and begin treating it as a
          living metabolism: work leaves traces, traces gather into unexpected adjacencies,
          reflection compresses them into judgment, and judgment re-enters the next act of work. Five
          movements sustain that cycle, whether it runs inside a single practitioner&rsquo;s sessions
          or across a group sharing the same ground.
        </p>

        <p>
          <em>Organic capture</em> keeps the line between thinking and recording thin. The work
          itself is the capture: positions taken, dead ends, open questions, revised drafts. A
          critical mind inscribes itself in motion.
        </p>

        <p>
          What capture records, <em>accumulation</em> keeps. It holds material before its use is
          legible, without asking each trace to justify itself on arrival. Relevance is decided
          later, by questions that do not exist yet, so the wider the field that is kept, the more a
          future moment has to draw on.
        </p>

        <p>
          Kept without care, though, accumulation degrades into noise. <em>Distillation</em> is the
          composting and pruning that keeps the ground fertile: naming patterns as they harden and
          turning scattered episodes into durable models and decisions. It compresses without
          amputating, so when a conclusion cracks, the original trace is still there to interrogate.
        </p>

        <p>
          <em>Sense-making</em> is where the prepared ground meets a live question. Faced with a real
          task, human and agent read the accumulated ground against the present moment and compose a
          situated perspective. What sat in the soil without a clear job finally shows why it
          belonged there.
        </p>

        <p>
          Then the work moves forward, altered by <em>experience</em>, exposing sharper surfaces and
          leaving denser traces behind.
        </p>

        <p>
          Alone with an agent, a person can feel this within days: sessions stop restarting from
          amnesia, and prior judgment stays alive as reachable working memory. When a multitude tends
          the same ground, the effect multiplies, as differing vantage points, vocabularies, and
          disagreements cross-pollinate from every edge, opening individual knowledge practice into{" "}
          <GraphLink slug="towards-shared-minds">shared minds</GraphLink>.
        </p>
      </section>

      <LoopMetabolismFigure />

      <section id="entropy-and-tending">
        <h2>Entropy and Tending</h2>

        <p>
          Wild or curated, every garden is shaped by processes larger than any gardener: water
          settling where the ground dips, seeds taking where the light falls. Tending works with
          these flows rather than against them, channeling what is already moving toward an
          intention. What no garden escapes is the rate of inflow: past a certain pace,
          self-organization tips into disorder and, eventually, collapse.
        </p>

        <p>
          Generation has become nearly free. Agents now produce code, arguments, explorations, and
          drafts faster than any mind can integrate them. Left untended, that velocity breeds{" "}
          <GraphLink slug="cognitive-entropy">cognitive entropy</GraphLink>, the steady disordering
          of a system&rsquo;s interior life as state piles up faster than legibility can follow. Its
          symptoms are familiar: branches that fork and vanish, settled questions relitigated, and
          summaries that drift from reality until trust erodes and everything has to be rediscovered.
        </p>

        <p>
          In the face of hypergenerativity, certain reflexes speed that decay. They are reflexes of
          first-order control: impose a structure, script the path, compress for brevity, keep
          everything. Permaculture offers a different stance, one that restores a field&rsquo;s flows
          until the ground neither floods into a swamp nor dries into erosion. Seen that way, each
          failure mode becomes an opening for context gardening.
        </p>

        <div className="eg-pairs">
          <div className="eg-pair-item">
            <p>
              <span className="eg-pair-head">
                Rigid taxonomies<span className="eg-pair-arrow">&rarr;</span>emergent structure.
              </span>{" "}
              Folder hierarchies drawn up in advance age faster than the work they are meant to hold.
              The moment a schema lags behind practice, people route around it and the real record
              dissipates into shadow channels. The remedy is to keep records plain, versioned, and
              open, and let structure grow out of use. Soil like this preserves causal history and
              outlives whatever model or interface arrives next.
            </p>
          </div>

          <div className="eg-pair-item">
            <p>
              <span className="eg-pair-head">
                Scripted workflows<span className="eg-pair-arrow">&rarr;</span>rich soil and sharp
                tools.
              </span>{" "}
              Scripting every step an agent must take fights the grain of capable intelligence, and
              the script breaks the first time reality departs from it. The better move is to
              separate retrieval from judgment. Let deterministic, bounded search gather the raw
              evidence, and let intelligence compose the reading. A reasoning agent needs a fertile
              field and sharp instruments instead of a narrow rail.
            </p>
          </div>

          <div className="eg-pair-item">
            <p>
              <span className="eg-pair-head">
                Destructive summaries<span className="eg-pair-arrow">&rarr;</span>distillation with
                provenance.
              </span>{" "}
              In the name of brevity, summaries smooth away contradiction, doubt, and source trails,
              and what remains is confident fiction. Distillation takes another route. Work is first
              broken into atomic fragments, and fragments are distilled into observations. Each
              observation is then refined in dedicated workflows: tested against fresh evidence, set
              beside the contradictions it raises, and read back in its original context. The result
              is compressed, yet every step stays on record, so any conclusion can be traced to the
              episodes it came from and reopened when an assumption cracks.
            </p>
          </div>

          <div className="eg-pair-item">
            <p>
              <span className="eg-pair-head">
                Passive hoarding<span className="eg-pair-arrow">&rarr;</span>reflective tending.
              </span>{" "}
              Storage is not memory. An archive that only grows eventually buries the very
              adjacencies it was meant to preserve, until finding anything costs more than starting
              over. Reflective tending is the deliberate return: pruning dead branches, naming
              contradictions, and noticing where the archive still has gaps.
            </p>
          </div>
        </div>

        <p>
          Underneath all four runs one pairing: reflexive capture in motion, reflective tending in
          return. Over time the two mature into{" "}
          <GraphLink slug="sentience-mechanisms">sentience mechanisms</GraphLink>: quiet feedback
          loops that register drift, surface forgotten threads, and show where the ground needs care.
        </p>
      </section>

      <EntropyTendingFigure />

      <section id="the-soil">
        <h2>The Soil</h2>

        <p className="lead">Every garden starts with an accumulative substrate.</p>

        <p>
          We are building <strong>Egregore</strong> as an environment shaped around the physics of
          context gardening. Underneath, memory stays durable, versioned, and yours &mdash; open
          ground legible to both humans and agents. At the edges, it gathers the natural traces of
          work without turning you into a full-time archivist. Across time, it holds the loop of
          accumulation, distillation, and sense-making open, waiting for the moment a new question
          renders an old trace indispensable.
        </p>

        <p className="closing-line">
          A garden that hopes to become a mind has to stay open to what it cannot yet name.
        </p>
      </section>
    </EssayShell>
  );
}
