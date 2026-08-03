from config import supabase

from services.knowledge_builder.interview_sources import discover_interview_sources
from services.knowledge_builder.interview_ques import extract_interview_questions


def build_interview_bank(user_id: str):

    result = (
        supabase
        .table("resume_data")
        .select("parsed_json")
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )

    if not result.data:
        raise Exception("Resume not found.")

    parsed_json = result.data[0]["parsed_json"]

    skills = parsed_json.get("skills", [])

    interview_topics = []

    failed = []

    for skill in skills:

        print(f"\nProcessing: {skill}")

        try:

            print("Step 1")

            sources = discover_interview_sources(skill)

            print("Step 2", sources)

            if not sources:

                failed.append(skill)
                continue

            source = sources[0]

            print("Step 3", source)

            interview_json = extract_interview_questions(source)

            print("Step 4")

            interview_topics.append(interview_json)

        except Exception as e:

            print(skill, e)
            failed.append(skill)

    return {
        "interview_topics": interview_topics,
        "failed": failed
    }


#TODO: handle formatting 
# TODO: handle failed skills
# 
#         },
#         {
#           "question": "Question 50: Are you applying for other jobs?",
#           "answer": "This question can be tricky, but honesty and transparency are key. Here's a template you can adapt:\nHow to Answer this Question:\nAcknowledge your job search : Be honest about your job applications.\nHighlight your interest : Explain why you’re interested in this specific role.\nFrame it positively : Mention how exploring multiple options helps you make an informed decision.\nExpress enthusiasm : Show your commitment and interest in the role."
#         }
#       ]
#     }
#   ],
#   "failed": [
#     "Python",
#     "C++",
#     "JavaScript",
#     "Node.js",
#     "pandas",
#     "Git",
#     "GitHub",
#     "Postman",
#     "Data Structures and Algorithms",
#     "OOPS"
#   ]
# } 