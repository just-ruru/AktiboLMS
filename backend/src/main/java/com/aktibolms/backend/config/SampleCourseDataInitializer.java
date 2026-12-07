package com.aktibolms.backend.config;

import com.aktibolms.backend.entity.ContentBlockType;
import com.aktibolms.backend.entity.Course;
import com.aktibolms.backend.entity.CourseModule;
import com.aktibolms.backend.entity.CourseStatus;
import com.aktibolms.backend.entity.Instructor;
import com.aktibolms.backend.entity.Lesson;
import com.aktibolms.backend.entity.LessonContentBlock;
import com.aktibolms.backend.entity.Quiz;
import com.aktibolms.backend.repository.CourseModuleRepository;
import com.aktibolms.backend.repository.CourseRepository;
import com.aktibolms.backend.repository.InstructorRepository;
import com.aktibolms.backend.repository.LessonContentBlockRepository;
import com.aktibolms.backend.repository.LessonRepository;
import com.aktibolms.backend.repository.QuizRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Component
@ConditionalOnProperty(name = "app.sample-data.enabled", havingValue = "true", matchIfMissing = false)
public class SampleCourseDataInitializer implements ApplicationRunner {

    private final CourseRepository courseRepository;
    private final CourseModuleRepository moduleRepository;
    private final LessonRepository lessonRepository;
    private final LessonContentBlockRepository blockRepository;
    private final QuizRepository quizRepository;
    private final InstructorRepository instructorRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    public SampleCourseDataInitializer(
            CourseRepository courseRepository,
            CourseModuleRepository moduleRepository,
            LessonRepository lessonRepository,
            LessonContentBlockRepository blockRepository,
            QuizRepository quizRepository,
            InstructorRepository instructorRepository,
            BCryptPasswordEncoder passwordEncoder) {
        this.courseRepository = courseRepository;
        this.moduleRepository = moduleRepository;
        this.lessonRepository = lessonRepository;
        this.blockRepository = blockRepository;
        this.quizRepository = quizRepository;
        this.instructorRepository = instructorRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (instructorRepository.count() == 0) {
            instructorRepository.save(new Instructor(
                    "INST-001",
                    "Sample",
                    "Instructor",
                    "instructor@aktibo.edu",
                    passwordEncoder.encode("Instructor123!"),
                    "Default sample instructor account."
            ));
        }
        List<SampleCourse> samples = List.of(
                new SampleCourse(
                        "CSIT001",
                        "Information Management",
                        "Learn how relational data is organized and queried.",
                        "Relational databases",
                        "A relational database stores related data in tables. A primary key identifies each row; a foreign key connects rows across tables.",
                        "Identify keys",
                        "[{\"prompt\":\"Which key uniquely identifies a row?\",\"options\":[\"Primary key\",\"Foreign key\"],\"correctIndex\":0}]",
                        null,
                        null),
                new SampleCourse(
                        "CSIT002",
                        "Data Analytics",
                        "Practice turning small datasets into useful summaries.",
                        "Summarizing data",
                        "A useful summary starts with a clear question. Check the columns, note missing values, then calculate only the measure that answers that question.",
                        "Compute a mean",
                        "[{\"prompt\":\"Which measure is the sum divided by the number of values?\",\"options\":[\"Mean\",\"Range\"],\"correctIndex\":0}]",
                        "Python",
                        "values = [4, 6, 8]\nmean = sum(values) / len(values)\nprint(mean)"),
                new SampleCourse(
                        "CSIT003",
                        "Java Programming OOP",
                        "Explore object-oriented programming with a runnable Java example.",
                        "Objects and methods",
                        "An object combines state and behavior. A class defines the fields and methods used to create objects.",
                        "Run the class example",
                        "[{\"prompt\":\"What defines the state and behavior of objects?\",\"options\":[\"A class\",\"A loop\"],\"correctIndex\":0}]",
                        "Java",
                        "class Main {\n  public static void main(String[] args) {\n    Student student = new Student(\"Maya\");\n    System.out.println(student.greeting());\n  }\n}\n\nclass Student {\n  private final String name;\n\n  Student(String name) {\n    this.name = name;\n  }\n\n  String greeting() {\n    return \"Hello, \" + name;\n  }\n}"));

        for (SampleCourse sample : samples) {
            if (!courseRepository.existsByCourseCode(sample.courseCode())) {
                createSampleCourse(sample);
            }
        }
    }

    private void createSampleCourse(SampleCourse sample) {
        Course course = new Course();
        course.setCourseCode(sample.courseCode());
        course.setCourseTitle(sample.courseTitle());
        course.setDescription(sample.description());
        course.setUnits(3);
        course.setStatus(CourseStatus.PUBLISHED);
        course.setModulesSequential(false);
        course = courseRepository.save(course);

        CourseModule module = new CourseModule();
        module.setCourse(course);
        module.setModuleTitle(sample.moduleTitle());
        module.setSequenceOrder(1);
        module.setPublished(true);
        module.setLessonsSequential(false);
        module = moduleRepository.save(module);

        Lesson lesson = new Lesson();
        lesson.setModule(module);
        lesson.setTitle(sample.moduleTitle());
        lesson.setDescription("A short lesson with a quick recall check.");
        lesson.setSequenceOrder(1);
        lesson.setPublished(true);
        lesson = lessonRepository.save(lesson);

        LessonContentBlock textBlock = new LessonContentBlock();
        textBlock.setModule(module);
        textBlock.setLesson(lesson);
        textBlock.setBlockType(ContentBlockType.TEXT);
        textBlock.setTitle(sample.moduleTitle());
        textBlock.setContent(sample.lessonText());
        textBlock.setSequenceOrder(1);
        textBlock.setPublished(true);
        blockRepository.save(textBlock);

        if (sample.codeLanguage() != null) {
            LessonContentBlock codeBlock = new LessonContentBlock();
            codeBlock.setModule(module);
            codeBlock.setLesson(lesson);
            codeBlock.setBlockType(ContentBlockType.CODE);
            codeBlock.setTitle("Try it: " + sample.moduleTitle());
            codeBlock.setLanguage(sample.codeLanguage().toLowerCase());
            codeBlock.setContent(sample.code());
            codeBlock.setSequenceOrder(2);
            codeBlock.setPublished(true);
            blockRepository.save(codeBlock);
        }

        Quiz quiz = new Quiz();
        quiz.setModule(module);
        quiz.setLesson(lesson);
        quiz.setTitle(sample.quizTitle());
        quiz.setQuestionsJson(sample.questionsJson());
        quiz.setPassingScore(70);
        quiz.setSequenceOrder(sample.codeLanguage() == null ? 2 : 3);
        quiz.setPublished(true);
        quizRepository.save(quiz);
    }

    private record SampleCourse(
            String courseCode,
            String courseTitle,
            String description,
            String moduleTitle,
            String lessonText,
            String quizTitle,
            String questionsJson,
            String codeLanguage,
            String code) {}
}
