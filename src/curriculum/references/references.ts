// Evidence references. Full records (authors, year, DOI, method, limits,
// how much was read) live in EVIDENCE.md — this list only links lessons to them.
export interface EvidenceRef {
  id: string;
  /** record number in EVIDENCE.md */
  evidenceNo: number;
  title: string;
}

export const REFERENCES: EvidenceRef[] = [
  { id: 'ev1', evidenceNo: 1, title: "Learning and Teaching with Learning Trajectories（[LT]²）網站" },
  { id: 'ev2', evidenceNo: 2, title: "Learning and Teaching Early Math: The Learning Trajectories Approach（3rd ed.）" },
  { id: 'ev3', evidenceNo: 3, title: "Experimental Evaluation of the Effects of a Research-Based Preschool Mathematics Curriculum（Building Blocks）" },
  { id: 'ev4', evidenceNo: 4, title: "Subitizing: What Is It? Why Teach It?" },
  { id: 'ev5', evidenceNo: 5, title: "Fostering Computation Competence with Non-Counting Strategies and Conceptual Subitizing in Grade 1: An Intervention Study in Inclusive Classrooms" },
  { id: 'ev6', evidenceNo: 6, title: "The Concrete–Representational–Abstract Approach for Students With Learning Disabilities: An Evidence-Based Practice Synthesis" },
  { id: 'ev7', evidenceNo: 7, title: "Evidence-Based Practices: Applications of Concrete Representational Abstract Framework across Math Concepts for Students with Mathematics Disabilities" },
  { id: 'ev8', evidenceNo: 8, title: "Concreteness Fading in Mathematics and Science Instruction: A Systematic Review" },
  { id: 'ev9', evidenceNo: 9, title: "\"Concreteness Fading\" Promotes Transfer of Mathematical Knowledge" },
  { id: 'ev10', evidenceNo: 10, title: "Benefits of \"Concreteness Fading\" for Children's Mathematics Understanding" },
  { id: 'ev11', evidenceNo: 11, title: "What Is Made Possible to Learn When Using the Variation Theory of Learning in Teaching Mathematics?" },
  { id: 'ev12', evidenceNo: 12, title: "Can Guidance During Play Enhance Children's Learning and Development in Educational Contexts? A Systematic Review and Meta-Analysis" },
  { id: 'ev13', evidenceNo: 13, title: "Guided Play: Where Curricular Goals Meet a Playful Pedagogy" },
  { id: 'ev14', evidenceNo: 14, title: "IES WWC Practice Guide 26：Assisting Students Struggling with Mathematics: Intervention in the Elementary Grades" },
  { id: 'ev15', evidenceNo: 15, title: "IES WWC Practice Guide 18：Teaching Math to Young Children" },
  { id: 'ev16', evidenceNo: 16, title: "Structuring the Transition From Example Study to Problem Solving in Cognitive Skill Acquisition: A Cognitive Load Perspective" },
  { id: 'ev17', evidenceNo: 17, title: "Cognitive Load During Problem Solving: Effects on Learning" },
  { id: 'ev18', evidenceNo: 18, title: "CAST Universal Design for Learning Guidelines version 3.0" },
  { id: 'ev19', evidenceNo: 19, title: "The Effectiveness of Universal Design for Learning: A Meta-Analysis of Literature between 2013 and 2016" },
  { id: 'ev20', evidenceNo: 20, title: "Universal Design for Learning (UDL): A Content Analysis of Peer Reviewed Journals from 2012 to 2015" },
  { id: 'ev21', evidenceNo: 21, title: "Achievement of Learners Receiving UDL Instruction: A Meta-Analysis" },
  { id: 'ev22', evidenceNo: 22, title: "Promoting Broad and Stable Improvements in Low-Income Children's Numerical Knowledge Through Playing Number Board Games" },
  { id: 'ev23', evidenceNo: 23, title: "Playing Linear Number Board Games—But Not Circular Ones—Improves Low-Income Preschoolers' Numerical Understanding" },
  { id: 'ev24', evidenceNo: 24, title: "Training Arithmetical Skills When Finger Counting and Working Memory Cannot Be Used: A Single Case Study in a Child with Cerebral Palsy" },
  { id: 'ev25', evidenceNo: 25, title: "A Number Sense Intervention for Low-Income Kindergartners at Risk for Mathematics Difficulties" },
  { id: 'ev26', evidenceNo: 26, title: "Task Engagement and Mathematics Performance in Children with Attention-Deficit Hyperactivity Disorder: Effects of Supplemental Computer Instruction" },
  { id: 'ev27', evidenceNo: 27, title: "The Effects of Computer-Assisted Instruction on the Mathematics Performance and Classroom Behavior of Children With ADHD" },
  { id: 'ev28', evidenceNo: 28, title: "The Effects of School-Based Interventions for Attention Deficit Hyperactivity Disorder: A Meta-Analysis 1996–2010" },
  { id: 'ev29', evidenceNo: 29, title: "Making Content Usable for People with Cognitive and Learning Disabilities" },
  { id: 'ev30', evidenceNo: 30, title: "Web Content Accessibility Guidelines (WCAG) 2.2" },
  { id: 'ev31', evidenceNo: 31, title: "Requirements for Chinese Text Layout（clreq，中文排版需求）" },
];

export const REFERENCE_BY_ID: Record<string, EvidenceRef> = Object.fromEntries(REFERENCES.map((r) => [r.id, r]));
