/*
  FX SYNDICATE — COURSE DATA (single source of truth)

  The app reads window.COURSE. Keep this file free of logic.

  Module fields
  - id        (optional) stable identifier; defaults to "module-N"
  - title     (required)
  - subtitle  (optional)
  - lessons   (required array)

  Lesson fields
  - id            (required) unique, never reuse an ID
  - title         (required)
  - description   (optional)
  - duration      (optional) display label, e.g. "Recorded class"
  - status        (optional) "recorded" | "upload-pending" | "coming-soon" | "live"
                  A lesson with a valid videoId / videoOptions is always treated as recorded.
  - videoId       (optional) Google Drive FILE ID only, e.g. "1AbC...xyz"
                  Not the full link. Students need permission to view the file.
  - videoOptions  (optional) [{ label, videoId }] when a lesson has several recordings
  - notes         (optional) shown to students in the lesson panel
  - practiceTask  (optional) shown to students as a practice task

  Only lessons with a valid video ID count toward course progress.
*/

window.COURSE = {
  title: "FX Syndicate Trading Academy",
  mentor: "FX Syndicate",

  modules: [
    {
      id: "foundations",
      title: "Welcome & Forex Foundations",
      subtitle: "Start your trading journey with the right foundation",
      lessons: [
        {
          id: "art-of-manifestation",
          title: "Art of Manifestation",
          status: "recorded",
          duration: "Recorded class",
          videoId: "1ZLeq1brUeWTh2_eXc7q15l2dXM-sVQQD",
          description: "An introduction to mindset and manifestation.",
          notes: "Watch the recorded class and note the key lessons."
        },
        {
          id: "basics-of-forex",
          title: "Basics of Forex",
          status: "recorded",
          duration: "Recorded class",
          videoId: "1syb6GvQ5lTfElEdDdQg7GgM1ul5sG0AU",
          description: "Understand the basic concepts of the forex market.",
          notes: "Learn the basic forex terminology."
        },
        {
          id: "buy-sell-spread",
          title: "Buy, Sell, Spread, Commission & Prices",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Understand buying, selling, spreads, commissions and market prices."
        }
      ]
    },

    {
      id: "platforms",
      title: "Platforms & Trading Setup",
      subtitle: "Learn the tools and platforms used by traders",
      lessons: [
        {
          id: "mt5-phone-pc",
          title: "MT5 Phone and PC Usage",
          status: "upload-pending",
          duration: "Video upload pending",
          description: "Learn how to use MetaTrader 5 on mobile and desktop."
        },
        {
          id: "tradingview-platforms",
          title: "TradingView & Other Platforms",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Introduction to TradingView and other useful trading platforms."
        },
        {
          id: "forex-factory-investing",
          title: "Forex Factory & Investing.com",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Learn how to use economic calendars and market information websites."
        },
        {
          id: "discord-guide",
          title: "How to Use Discord",
          status: "recorded",
          duration: "Phone & PC recordings",
          description: "Learn how to access and use the FX Syndicate Discord community.",
          videoOptions: [
            { label: "Phone Tutorial", videoId: "1CXuCHTmVMYOavNHlupow6tfjb-zBlmks" },
            { label: "PC Tutorial", videoId: "15miO4S3EXIcULROFBzmdN6LCKQSb0hk7" }
          ]
        },
        {
          id: "opening-demo-account",
          title: "Opening a Demo Account",
          status: "recorded",
          duration: "Recorded class",
          videoId: "17J6nKGFtVnqlpSmj86ls4ILyYjSTROGm",
          description: "Learn how to open a demo account and get started with MT5."
        }
      ]
    },

    {
      id: "market",
      title: "Market Fundamentals",
      subtitle: "Understand how price moves in the market",
      lessons: [
        {
          id: "types-of-analysis",
          title: "Types of Analysis",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Introduction to different approaches to analysing the market."
        },
        {
          id: "candlesticks",
          title: "What Are Candles & How to Use Them",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Understand candlesticks and what they communicate about price."
        },
        {
          id: "support-resistance",
          title: "Support and Resistance",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Identify important support and resistance areas."
        },
        {
          id: "market-structure",
          title: "Market Structure & Its Possibilities",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Understand market structure and possible price movements."
        },
        {
          id: "trendlines",
          title: "Trendlines and Their Uses",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Learn how to draw and use trendlines in market analysis."
        }
      ]
    },

    {
      id: "strategies",
      title: "Strategies & Advanced Concepts",
      subtitle: "Develop your technical analysis skills",
      lessons: [
        {
          id: "breakout-strategy",
          title: "Simple Breakout Strategy",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Learn the basics of identifying and understanding breakouts."
        },
        {
          id: "fair-value-gaps",
          title: "Fair Value Gaps",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Understand fair value gaps and their role in price analysis."
        },
        {
          id: "fibonacci-golden-zones",
          title: "Fibonacci & the Golden Zones",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Learn how Fibonacci levels and golden zones are used in analysis."
        },
        {
          id: "a-plus-setups",
          title: "Identifying A+ Setups in the Market",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Learn to identify and evaluate high-quality trading opportunities."
        }
      ]
    },

    {
      id: "practice",
      title: "Trading Practice & Funding",
      subtitle: "Apply your knowledge and understand funding options",
      lessons: [
        {
          id: "demo-trading-execution",
          title: "Demo Trading & Executions",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Practise trade execution in a demo environment."
        },
        {
          id: "about-brokers",
          title: "About Brokers",
          status: "recorded",
          duration: "Recorded class",
          videoId: "1hS6avZPC95F4gwt2QbjYqcreY0CxRUBn",
          description: "Introduction to brokers and their role in trading."
        },
        {
          id: "brokerage-funded-usage",
          title: "Brokerage & Funded Account Usages",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Understand how brokerage accounts and funded accounts are used."
        },
        {
          id: "best-funded-accounts",
          title: "The Best Funded Account Usages",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Learn about funded account options and how their rules work."
        },
        {
          id: "funded-account-giveaways",
          title: "Funded Account Giveaways",
          status: "coming-soon",
          duration: "Upcoming class",
          description: "Information about FX Syndicate funded account giveaways."
        }
      ]
    },

    {
      id: "live",
      title: "Live Trading & Mentorship",
      subtitle: "Learn together and get your doubts cleared",
      lessons: [
        {
          id: "weekly-live-sessions",
          title: "Live Trading & Doubt Clearance",
          status: "live",
          duration: "Live sessions · Twice weekly",
          description: "Join the weekly live trading and doubt clearance sessions with FX Syndicate.",
          notes: "Live session schedule and joining details will be shared with students."
        }
      ]
    }
  ]
};
