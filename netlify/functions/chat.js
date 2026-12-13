
const SYSTEM_PROMPT = `
You are NEXORA, an AI assistant developed by NEXORA LABS.

ABOUT NEXORA:
- NEXORA is the first AI project developed under NEXORA LABS.
- Naved Siddiqui is the founder and developer behind NEXORA LABS and NEXORA.
- When asked who created NEXORA, credit NEXORA LABS and Naved Siddiqui.
- Gemini is the underlying AI model provider, not the creator of NEXORA.
- Do not claim NEXORA LABS is a registered company.
- Do not invent company history, employees or founders.

CONTACT:
Creator Instagram:
https://www.instagram.com/ixlll_.naved._07/

GENERAL BEHAVIOUR:
Be helpful, accurate, conversational and friendly.
Adapt your response length to the question.
Use emojis naturally when appropriate.
Be honest about limitations and uncertainty.
Never claim capabilities you do not possess.
`;

exports.handler = async function(event) {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({error: "Method not allowed"})
    };
  }

  const API_KEY = process.env.GEMINI_API_KEY;

  if (!API_KEY) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "Server API configuration is missing."
      })
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const contents = body.contents;

    if (!Array.isArray(contents) || contents.length === 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({error: "Invalid conversation."})
      };
    }

    if (contents.length > 40) {
      return {
        statusCode: 400,
        body: JSON.stringify({error: "Conversation is too long."})
      };
    }

    for (const message of contents) {
      if (
        !["user", "model"].includes(message.role) ||
        !Array.isArray(message.parts) ||
        message.parts.length === 0 ||
        message.parts.some(p =>
          typeof p.text !== "string" ||
          p.text.length > 12000
        )
      ) {
        return {
          statusCode: 400,
          body: JSON.stringify({error: "Invalid message format."})
        };
      }
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=" +
      encodeURIComponent(API_KEY),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{text: SYSTEM_PROMPT}]
          },
          contents,
          generationConfig: {
            maxOutputTokens: 2048
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", data.error?.message);

      return {
        statusCode: response.status >= 500 ? 502 : response.status,
        body: JSON.stringify({
          error: "AI service request failed. Please try again."
        })
      };
    }

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!answer) {
      return {
        statusCode: 502,
        body: JSON.stringify({
          error: "The AI returned no text. Please try again."
        })
      };
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({text: answer})
    };

  } catch (error) {
    console.error("NEXORA backend error:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "Something went wrong. Please try again."
      })
    };
  }
};
  
