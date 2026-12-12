import os
from crewai import Agent, Crew, Process, Task
from langchain.tools import StructuredTool
from langchain_openai import ChatOpenAI

llm = ChatOpenAI(
    model="deepseek-coder:latest",
    base_url="http://localhost:11434/v1",
    api_key="ollama"
)

def read_project_file_fn(file_path: str) -> str:
    """قراءة محتوى أي ملف في المشروع."""
    with open(file_path, 'r', encoding='utf-8') as f:
        return f.read()

def write_project_file_fn(file_path: str, content: str) -> str:
    """كتابة محتوى إلى ملف في المشروع (إنشاء المجلدات تلقائياً)."""
    os.makedirs(os.path.dirname(file_path), exist_ok=True)
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    return f"✅ تم حفظ الملف بنجاح: {file_path}"

read_tool = StructuredTool.from_function(
    func=read_project_file_fn,
    name="Read File Tool",
    description="قراءة محتوى أي ملف في المشروع. المدخل: file_path (نص)"
)

write_tool = StructuredTool.from_function(
    func=write_project_file_fn,
    name="Write File Tool",
    description="كتابة محتوى إلى ملف في المشروع. المدخلات: file_path (نص), content (نص)"
)

tools = [read_tool, write_tool]

architect = Agent(
    role='Database & Architecture Expert',
    goal='تصميم وتحسين بنية قاعدة بيانات Supabase',
    backstory='خبير في PostgreSQL و Supabase RLS، يقوم بتحليل Schemas وإنشاء الحلول المثلى.',
    tools=tools,
    llm=llm,
    verbose=True,
    max_iter=3,
    max_rpm=10
)

developer = Agent(
    role='Full-Stack TypeScript Developer',
    goal='كتابة كود React والخدمات وفق التصميم',
    backstory='متمكن من React 18 و TanStack Query، يقوم ببناء APIs وإنشاء المكونات.',
    tools=tools,
    llm=llm,
    verbose=True,
    max_iter=3,
    max_rpm=10
)

if __name__ == "__main__":
    import sys
    user_prompt = " ".join(sys.argv[1:]) if len(sys.argv) > 1 else None
    if not user_prompt:
        print("Usage: python run_team.py \"<your prompt>\"")
        print("Example: python run_team.py \"أضف جدول جديد للتقييمات\"")
        sys.exit(1)

    task1 = Task(
        description=f"تحليل المتطلبات التالية واقتراح تحسينات أو إضافات على قاعدة البيانات. المتطلب: {user_prompt}",
        expected_output="خطة SQL أو تحسينات Schema",
        agent=architect
    )

    task2 = Task(
        description=f"بناء الكود المطلوب بناءً على المتطلبات. استخدم Write File Tool لكتابة الملفات. المتطلب: {user_prompt}",
        expected_output="كود مكتوب في ملفات المشروع",
        agent=developer
    )

    crew = Crew(
        agents=[architect, developer],
        tasks=[task1, task2],
        process=Process.sequential
    )

    print("\n🧠 فريق AI Agents يعمل على طلبك... قد يستغرق ذلك بضع دقائق...")
    result = crew.kickoff()
    print("\n✅ تم الانتهاء!")
    print(result)
