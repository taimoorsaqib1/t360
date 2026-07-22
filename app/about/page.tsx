import type { Metadata } from "next";
import { AssetSlot } from "@/components/media/AssetSlot";
import { LinkButton } from "@/components/core/LinkButton";
import { eyebrow, h2, lead, wrap } from "@/lib/section-styles";

export const metadata: Metadata = {
  title: "About Us, T360nBeyond",
  description:
    "T360nBeyond is a dedicated partner in your professional journey, committed to empowering language professionals to achieve their highest potential through unparalleled training and continuous growth.",
};

export default function AboutPage() {
  return (
    <div>

      {/* ── HERO ── */}
      <section
        style={{
          background: "var(--t360-blue)",
          padding: "80px 0 88px",
          textAlign: "center",
        }}
      >
        <div style={{ ...wrap, maxWidth: 860 }}>
          <p
            style={{
              ...eyebrow,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 20,
            }}
          >
            About T360nBeyond
          </p>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 50,
              color: "#fff",
              letterSpacing: "-.02em",
              lineHeight: 1.1,
              margin: "0 0 24px",
            }}
          >
            We Exist Because Every Word You Interpret Matters.
          </h1>
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontSize: 20,
              lineHeight: 1.65,
              color: "rgba(255,255,255,0.88)",
              margin: "0 auto 40px",
              maxWidth: 740,
            }}
          >
            T360nBeyond is more than a training provider. We are a dedicated
            partner in your professional journey, committed to empowering
            language professionals to achieve their highest potential, one
            course, one skill, and one career milestone at a time.
          </p>
          <LinkButton
            href="#mission"
            variant="ghost"
            size="lg"
            style={{ color: "#fff", border: "2px solid rgba(255,255,255,.7)" }}
          >
            Meet Our Mission
          </LinkButton>
        </div>
      </section>

      {/* ── MISSION ── */}
      <section
        id="mission"
        style={{ background: "#fff", padding: "80px 0" }}
      >
        <div
          style={{
            ...wrap,
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 60,
            alignItems: "start",
          }}
        >
          <div>
            <p style={{ ...eyebrow, marginBottom: 16 }}>Our Mission</p>
            <blockquote
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 700,
                fontSize: 24,
                color: "var(--t360-blue)",
                lineHeight: 1.45,
                margin: 0,
                borderLeft: "4px solid var(--t360-orange)",
                paddingLeft: 24,
              }}
            >
              To empower you, the dedicated language professional, to achieve
              your highest potential, ensuring every word matters and every
              career path thrives through unparalleled training and continuous
              growth.
            </blockquote>
          </div>
          <div>
            <p style={{ ...eyebrow, marginBottom: 16 }}>Our Belief</p>
            <p style={{ ...lead, margin: 0 }}>
              We built T360nBeyond around one fundamental belief: that the
              interpreters who serve our communities, our courtrooms, and our
              healthcare systems deserve training that is as serious about
              excellence as they are.
            </p>
            <AssetSlot
              label="Interpreter at work"
              icon="fa-solid fa-language"
              style={{ height: 200, marginTop: 28, borderRadius: 12 }}
            />
          </div>
        </div>
      </section>

      {/* ── VISION ── */}
      <section
        style={{ background: "var(--blue-50)", padding: "80px 0" }}
      >
        <div style={{ ...wrap, maxWidth: 900 }}>
          <p style={{ ...eyebrow, textAlign: "center", marginBottom: 14 }}>
            Our Vision
          </p>
          <h2
            style={{
              ...h2,
              textAlign: "center",
              marginBottom: 36,
              fontSize: 40,
            }}
          >
            Where We&apos;re Going, Together
          </h2>
          <p style={{ ...lead, marginBottom: 22, textAlign: "center" }}>
            Our vision is to be the indispensable partner for every language
            professional, fostering a global community of master interpreters
            who confidently shape understanding and connection across cultures.
          </p>
          <p
            style={{
              ...lead,
              textAlign: "center",
              color: "var(--t360-blue)",
              fontWeight: 600,
            }}
          >
            We are not building a course catalog. We are building a movement:
            one where language professionals are recognized, supported, and
            continuously equipped to drive excellence and innovation in the
            field for decades to come.
          </p>
        </div>
      </section>

      {/* ── OUR STORY ── */}
      <section style={{ background: "#fff", padding: "80px 0" }}>
        <div
          style={{
            ...wrap,
            display: "grid",
            gridTemplateColumns: "340px 1fr",
            gap: 60,
            alignItems: "start",
          }}
        >
          <div>
            <p style={{ ...eyebrow, marginBottom: 14 }}>Our Story</p>
            <h2 style={{ ...h2, marginBottom: 0, fontSize: 36 }}>
              Why T360nBeyond Was Built
            </h2>
            <div
              style={{
                width: 56,
                height: 4,
                background: "var(--t360-orange)",
                marginTop: 20,
                borderRadius: 2,
              }}
            />
            <AssetSlot
              label="Mentorship moment"
              icon="fa-solid fa-users"
              style={{ height: 240, marginTop: 32, borderRadius: 12 }}
            />
          </div>
          <div style={{ paddingTop: 8 }}>
            <p style={{ ...lead, marginBottom: 18 }}>
              The interpreting profession demands an extraordinary combination
              of linguistic precision, cultural intelligence, subject matter
              expertise, and unshakeable professional ethics. Yet for too long,
              the continuing education options available to established
              interpreters have fallen short of those demands.
            </p>
            <p style={{ ...lead, marginBottom: 18 }}>
              Generic courses. Irrelevant content. Rigid schedules that ignore
              the realities of professional interpreting life. Training that
              checks a compliance box without ever truly advancing the
              practitioner.
            </p>
            <p
              style={{
                ...lead,
                marginBottom: 18,
                fontWeight: 700,
                color: "var(--t360-blue)",
              }}
            >
              T360nBeyond was built as the answer to that gap.
            </p>
            <p style={{ ...lead, marginBottom: 18 }}>
              We created a learning environment where established interpreters,
              professionals who have already committed their careers to this
              craft, can find training that meets them at their level. Training
              that challenges them, respects their expertise, and gives them a
              genuine, clear path to mastery.
            </p>
            <p style={{ ...lead, margin: 0 }}>
              Because the communities, patients, and individuals who depend on
              your voice deserve nothing less than your very best. And your very
              best deserves a partner invested in helping you achieve it.
            </p>
          </div>
        </div>
      </section>

      {/* ── CORE VALUES ── */}
      <section
        style={{ background: "var(--gray-50)", padding: "88px 0" }}
      >
        <div style={wrap}>
          <p style={{ ...eyebrow, textAlign: "center", marginBottom: 14 }}>
            Core Values
          </p>
          <h2
            style={{
              ...h2,
              textAlign: "center",
              marginBottom: 16,
              fontSize: 38,
            }}
          >
            The Values That Guide Everything We Do
          </h2>
          <p
            style={{
              ...lead,
              textAlign: "center",
              maxWidth: 780,
              margin: "0 auto 56px",
            }}
          >
            Our core values aren&apos;t statements on a wall. They show up in how
            we design our courses, how we support our students, and how we show
            up for the interpreting community every single day.
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 28,
            }}
          >
            {[
              {
                icon: "fa-solid fa-star",
                title: "Excellence",
                color: "var(--t360-blue)",
                body: "We are committed to the highest standards of quality, accuracy, and professionalism in everything we offer. Our courses are meticulously designed, regularly updated with industry best practices, and delivered by instructors who are recognized leaders in their fields.",
                forYou:
                  "Rigorous, relevant content that directly translates into improved interpreting skills and genuine career readiness.",
              },
              {
                icon: "fa-solid fa-bolt",
                title: "Empowerment",
                color: "var(--t360-orange)",
                body: "We believe in equipping you with the knowledge, skills, and confidence to navigate even the most complex interpreting challenges and to advance your career with authority.",
                forYou:
                  "Practical, scenario-based learning environments that build your competence and your self-assurance in equal measure.",
              },
              {
                icon: "fa-solid fa-seedling",
                title: "Growth",
                color: "var(--t360-teal)",
                body: "We champion lifelong learning and professional development at every stage of your career, from foundational CEUs to advanced specialty tracks designed for the seasoned professional.",
                forYou:
                  "A diverse portfolio of courses and learning pathways that grow with you, keeping you current, competitive, and continually challenged.",
              },
              {
                icon: "fa-solid fa-sliders",
                title: "Flexibility",
                color: "var(--blue-700)",
                body: "We understand the demands of your profession and your personal life. High-quality professional development should never come at the cost of the work you've already built.",
                forYou:
                  "A blend of live, interactive sessions and convenient on-demand courses that adapt to your schedule, without ever compromising on the quality of your learning experience.",
              },
            ].map((v) => (
              <div
                key={v.title}
                style={{
                  background: "#fff",
                  borderRadius: 16,
                  padding: "36px 32px",
                  boxShadow: "0 2px 12px rgba(37,84,165,.07)",
                  borderTop: `4px solid ${v.color}`,
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: "50%",
                    background: `${v.color}18`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 18,
                  }}
                >
                  <i
                    className={v.icon}
                    style={{ color: v.color, fontSize: 20 }}
                  />
                </div>
                <h3
                  style={{
                    fontFamily: "var(--font-display)",
                    fontWeight: 800,
                    fontSize: 22,
                    color: "var(--gray-900)",
                    margin: "0 0 12px",
                  }}
                >
                  {v.title}
                </h3>
                <p
                  style={{
                    fontFamily: "var(--font-body)",
                    fontSize: 16,
                    lineHeight: 1.7,
                    color: "var(--text-body)",
                    margin: "0 0 16px",
                  }}
                >
                  {v.body}
                </p>
                <div
                  style={{
                    background: "var(--blue-50)",
                    borderRadius: 10,
                    padding: "14px 18px",
                    borderLeft: `3px solid ${v.color}`,
                  }}
                >
                  <p
                    style={{
                      fontFamily: "var(--font-body)",
                      fontSize: 14,
                      lineHeight: 1.6,
                      color: "var(--gray-700)",
                      margin: 0,
                    }}
                  >
                    <strong style={{ color: v.color }}>
                      What this looks like for you,
                    </strong>{" "}
                    {v.forYou}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── WHAT SETS US APART ── */}
      <section style={{ background: "#fff", padding: "88px 0" }}>
        <div style={wrap}>
          <p style={{ ...eyebrow, textAlign: "center", marginBottom: 14 }}>
            What Sets Us Apart
          </p>
          <h2
            style={{
              ...h2,
              textAlign: "center",
              marginBottom: 16,
              fontSize: 38,
            }}
          >
            What Makes T360nBeyond Different
          </h2>
          <p
            style={{
              ...lead,
              textAlign: "center",
              maxWidth: 820,
              margin: "0 auto 56px",
            }}
          >
            There is no shortage of CEU providers in the market. What there is a
            shortage of is training built specifically for the established,
            serious, career-driven interpreter. That is the gap T360nBeyond was
            designed to fill.
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 32,
            }}
          >
            {[
              {
                icon: "fa-solid fa-chalkboard-user",
                title: "Instructors Who Have Done the Work",
                body: "Our courses are designed and delivered by experienced interpreters and subject matter experts who bring genuine, practical mastery to every lesson. You learn from professionals who have navigated the same settings, challenges, and ethical dilemmas you face.",
              },
              {
                icon: "fa-solid fa-layer-group",
                title: "Depth Over Volume",
                body: "We don’t measure our value by the number of courses in our catalog. We measure it by the impact each course has on your confidence, your skills, and your career trajectory. Every T360nBeyond course is built to go deep, not just wide.",
              },
              {
                icon: "fa-solid fa-arrows-split-up-and-left",
                title: "Flexibility Without Compromise",
                body: "Live sessions and on-demand courses are not two different tiers of quality at T360nBeyond. They are two different formats delivering the same standard of expert instruction, because your learning preference should never mean settling for less.",
              },
              {
                icon: "fa-solid fa-people-group",
                title: "A Community Built Around You",
                body: "When you learn with T360nBeyond, you join a community of language professionals who share your commitment to excellence. A space to connect, to grow, and to be genuinely supported in the work that matters.",
              },
            ].map((item) => (
              <div
                key={item.title}
                style={{
                  display: "flex",
                  gap: 22,
                  alignItems: "flex-start",
                  background: "var(--gray-50)",
                  borderRadius: 16,
                  padding: "32px 28px",
                }}
              >
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: "var(--t360-blue)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <i
                    className={item.icon}
                    style={{ color: "#fff", fontSize: 22 }}
                  />
                </div>
                <div>
                  <h3
                    style={{
                      fontFamily: "var(--font-display)",
                      fontWeight: 700,
                      fontSize: 19,
                      color: "var(--gray-900)",
                      margin: "0 0 10px",
                      lineHeight: 1.3,
                    }}
                  >
                    {item.title}
                  </h3>
                  <p
                    style={{
                      fontFamily: "var(--font-body)",
                      fontSize: 16,
                      lineHeight: 1.7,
                      color: "var(--text-body)",
                      margin: 0,
                    }}
                  >
                    {item.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BRAND PROMISE ── */}
      <section
        style={{
          background: "var(--t360-blue)",
          padding: "80px 0",
        }}
      >
        <div style={{ ...wrap, maxWidth: 860, textAlign: "center" }}>
          <p
            style={{
              ...eyebrow,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 18,
            }}
          >
            Brand Promise
          </p>
          <h2
            style={{
              ...h2,
              color: "#fff",
              marginBottom: 30,
              fontSize: 38,
            }}
          >
            Our Promise to You
          </h2>
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontSize: 20,
              lineHeight: 1.7,
              color: "rgba(255,255,255,0.9)",
              margin: "0 0 20px",
            }}
          >
            T360nBeyond promises to be your trusted partner in lifelong
            learning, delivering the expertise, the flexibility, and the genuine
            care you need to excel in every interpreting challenge and advance
            your career with confidence.
          </p>
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontSize: 18,
              lineHeight: 1.65,
              color: "rgba(255,255,255,0.8)",
              margin: 0,
              fontStyle: "italic",
            }}
          >
            You have dedicated your career to making every word count. We are
            dedicated to making every course count for you.
          </p>
        </div>
      </section>

      {/* ── FOUNDER PORTRAIT ── */}
      <section style={{ background: "var(--gray-50)", padding: "80px 0" }}>
        <div
          style={{
            ...wrap,
            display: "grid",
            gridTemplateColumns: "300px 1fr",
            gap: 48,
            alignItems: "start",
          }}
        >
          <AssetSlot
            label="Giovanna Carriero-Contreras"
            icon="fa-solid fa-user"
            background="linear-gradient(160deg, var(--blue-700), var(--blue-900))"
            style={{ height: 340, borderRadius: 16, boxShadow: "var(--shadow-md)" }}
          />
          <div>
            <p style={{ ...eyebrow, marginBottom: 14 }}>Our Founder</p>
            <h2 style={{ ...h2, fontSize: 32, marginBottom: 6 }}>
              Giovanna Carriero-Contreras
            </h2>
            <p
              style={{
                fontFamily: "var(--font-body)",
                fontSize: 15,
                color: "var(--t360-orange)",
                fontWeight: 600,
                marginBottom: 20,
              }}
            >
              Trainer &amp; Subject Matter Expert
            </p>
            <p style={{ ...lead, marginBottom: 16 }}>
              My journey in interpreting and language services has been both
              rewarding and humbling. I am incredibly proud to be part of a
              growing profession that serves vital sectors like health care,
              education, legal, and social services.
            </p>
            <p style={{ ...lead }}>
              I envision a future where interpreting and translation are
              professionalized through skills building, continuing education,
              and legislative support, where language access empowers those who
              need it. Together, we can transform interpreting into a profession
              that truly bridges cultures and changes lives.
            </p>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section
        style={{
          background: "var(--t360-blue)",
          padding: "80px 0",
          textAlign: "center",
        }}
      >
        <div style={{ ...wrap, maxWidth: 800 }}>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: 40,
              color: "#fff",
              letterSpacing: "-.02em",
              margin: "0 0 18px",
            }}
          >
            Ready to Take Your Career Further?
          </h2>
          <p
            style={{
              fontFamily: "var(--font-body)",
              fontSize: 19,
              lineHeight: 1.65,
              color: "rgba(255,255,255,0.82)",
              margin: "0 0 40px",
            }}
          >
            Join a community of language professionals who are advancing their
            expertise, meeting their certification requirements, and mastering
            their craft, with T360nBeyond as their trusted partner.
          </p>
          <div
            style={{
              display: "flex",
              gap: 20,
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <LinkButton href="/courses/live" variant="accent" size="lg">
              Explore Our Courses
            </LinkButton>
            <LinkButton
              href="mailto:info@t360nbeyond.com"
              variant="ghost"
              size="lg"
              style={{ color: "#fff", border: "2px solid rgba(255,255,255,.7)" }}
            >
              Get in Touch
            </LinkButton>
          </div>
        </div>
      </section>

    </div>
  );
}
