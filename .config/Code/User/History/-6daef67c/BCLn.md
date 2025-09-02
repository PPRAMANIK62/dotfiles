# Database Concepts for Technical Interviews

This comprehensive guide covers essential database concepts with a focus on theoretical understanding and interview preparation.

## Table of Contents

1. [Relational Databases (SQL)](#relational-databases-sql)
2. [NoSQL Databases](#nosql-databases)
3. [ACID Properties](#acid-properties)
4. [Database Indexing](#database-indexing)
5. [Transactions and Isolation Levels](#transactions-and-isolation-levels)
6. [Database Design and Optimization](#database-design-and-optimization)
7. [Interview Questions](#interview-questions)

---

## Relational Databases (SQL)

### Normalization Forms

**Purpose**: Eliminate data redundancy and improve data integrity by organizing data into well-structured tables.

#### First Normal Form (1NF)

**Definition**: Each table cell contains only atomic (indivisible) values, and each record is unique.

**Rules**:

- No repeating groups or arrays
- Each column contains atomic values
- Each row is unique
- Order of rows and columns doesn't matter

**Example Violation**:

```
| StudentID | Name | Courses |
|-----------|------|---------|
| 1 | John | Math, Physics, Chemistry |
| 2 | Jane | Biology, Chemistry |
```

**1NF Compliant**:

```
| StudentID | Name | Course |
|-----------|------|--------|
| 1 | John | Math |
| 1 | John | Physics |
| 1 | John | Chemistry |
| 2 | Jane | Biology |
| 2 | Jane | Chemistry |
```

#### Second Normal Form (2NF)

**Definition**: Must be in 1NF and all non-key attributes must be fully functionally dependent on the primary key.

**Rules**:

- Must be in 1NF
- No partial dependencies (applies to composite primary keys)
- All non-key attributes depend on the entire primary key

**Example Violation** (Composite key: StudentID, CourseID):

```
| StudentID | CourseID | StudentName | CourseName | Instructor |
|-----------|----------|-------------|------------|------------|
| 1 | 101 | John | Math | Dr. Smith |
| 1 | 102 | John | Physics | Dr. Jones |
```

_Problem_: StudentName depends only on StudentID, not the full key.

**2NF Compliant**:

```
Students: | StudentID | StudentName |
Courses:  | CourseID | CourseName | Instructor |
Enrollments: | StudentID | CourseID |
```

#### Third Normal Form (3NF)

**Definition**: Must be in 2NF and no transitive dependencies exist.

**Rules**:

- Must be in 2NF
- No non-key attribute depends on another non-key attribute
- All attributes depend directly on the primary key

**Example Violation**:

```
| StudentID | StudentName | DepartmentID | DepartmentName |
|-----------|-------------|--------------|----------------|
| 1 | John | 10 | Computer Science |
| 2 | Jane | 20 | Mathematics |
```

_Problem_: DepartmentName depends on DepartmentID, not StudentID.

**3NF Compliant**:

```
Students: | StudentID | StudentName | DepartmentID |
Departments: | DepartmentID | DepartmentName |
```

#### Boyce-Codd Normal Form (BCNF)

**Definition**: A stronger version of 3NF where every determinant is a candidate key.

**Rules**:

- Must be in 3NF
- For every functional dependency X → Y, X must be a superkey

### SQL Joins

#### Inner Join

**Purpose**: Returns records that have matching values in both tables.

```sql
SELECT s.name, c.course_name
FROM students s
INNER JOIN enrollments e ON s.student_id = e.student_id
INNER JOIN courses c ON e.course_id = c.course_id;
```

#### Outer Joins

**Left Outer Join**: Returns all records from left table and matched records from right table.

```sql
SELECT s.name, c.course_name
FROM students s
LEFT JOIN enrollments e ON s.student_id = e.student_id
LEFT JOIN courses c ON e.course_id = c.course_id;
```

**Right Outer Join**: Returns all records from right table and matched records from left table.

**Full Outer Join**: Returns all records when there's a match in either table.

#### Cross Join

**Purpose**: Returns Cartesian product of both tables.

```sql
SELECT * FROM table1 CROSS JOIN table2;
```

### SQL Data Manipulation Language (DML)

#### Key Concepts:

**SELECT Statement Components**:

- SELECT clause: Specifies columns to retrieve
- FROM clause: Specifies source tables
- WHERE clause: Filters rows
- GROUP BY clause: Groups rows for aggregation
- HAVING clause: Filters groups
- ORDER BY clause: Sorts results

**Transaction Control**:

- **Explicit Transactions**: BEGIN TRANSACTION, COMMIT, ROLLBACK
- **Implicit Transactions**: Each statement is automatically committed
- **Autocommit Mode**: Default behavior in most databases

**UPSERT Operations**:

- INSERT ... ON DUPLICATE KEY UPDATE (MySQL)
- MERGE statement (SQL Server, Oracle)
- INSERT ... ON CONFLICT (PostgreSQL)

### Database Constraints

**Primary Key**:

- Uniquely identifies each row
- Cannot be NULL
- Only one per table
- Automatically creates unique index

**Foreign Key**:

- References primary key of another table
- Maintains referential integrity
- Can be NULL (unless specified otherwise)
- Supports CASCADE, SET NULL, RESTRICT actions

**Unique Constraint**:

- Ensures uniqueness across columns
- Allows one NULL value
- Can have multiple unique constraints per table

**Check Constraint**:

- Validates data based on condition
- Applied during INSERT/UPDATE operations

### Window Functions

**Purpose**: Perform calculations across a set of table rows related to the current row.

**Common Window Functions**:

- ROW_NUMBER(): Assigns unique sequential integers
- RANK(): Assigns rank with gaps for ties
- DENSE_RANK(): Assigns rank without gaps
- LAG()/LEAD(): Access previous/next row values
- SUM() OVER: Running totals
- AVG() OVER: Moving averages

**Example**:

```sql
SELECT
    employee_id,
    salary,
    ROW_NUMBER() OVER (ORDER BY salary DESC) as rank,
    SUM(salary) OVER (ORDER BY salary DESC) as running_total
FROM employees;
```

---

## NoSQL Databases

### Types of NoSQL Databases

#### Document-Based (MongoDB, CouchDB)

**Characteristics**:

- Store data as documents (JSON, BSON, XML)
- Schema-flexible
- Support nested structures
- Good for content management, catalogs

**Use Cases**:

- Content management systems
- Product catalogs
- User profiles
- Real-time analytics

**Advantages**:

- Flexible schema
- Natural data representation
- Horizontal scaling
- Rich query capabilities

**Disadvantages**:

- No ACID transactions across documents
- Data duplication
- Complex queries can be inefficient

#### Key-Value (Redis, DynamoDB, Riak)

**Characteristics**:

- Simple key-value pairs
- High performance
- Minimal query capabilities
- Excellent for caching

**Use Cases**:

- Session storage
- Caching layer
- Shopping carts
- User preferences

**Advantages**:

- Extremely fast
- Simple data model
- Highly scalable
- Low latency

**Disadvantages**:

- Limited query capabilities
- No complex relationships
- No secondary indexes (in pure key-value stores)

#### Column-Family (Cassandra, HBase)

**Characteristics**:

- Data stored in column families
- Wide-column store
- Optimized for write-heavy workloads
- Eventual consistency

**Use Cases**:

- Time-series data
- IoT applications
- Logging systems
- Analytics

**Advantages**:

- Excellent write performance
- Handles large volumes of data
- Flexible schema
- Horizontal scaling

**Disadvantages**:

- Complex data modeling
- Limited query flexibility
- Eventual consistency challenges

#### Graph Databases (Neo4j, Amazon Neptune)

**Characteristics**:

- Nodes and relationships
- Optimized for traversing relationships
- ACID properties
- Specialized query languages (Cypher, Gremlin)

**Use Cases**:

- Social networks
- Recommendation engines
- Fraud detection
- Knowledge graphs

**Advantages**:

- Excellent for relationship queries
- Intuitive data model for connected data
- Real-time recommendations
- Pattern matching

**Disadvantages**:

- Not suitable for simple queries
- Limited horizontal scaling
- Specialized skill requirements

---

## ACID Properties

### Atomicity

**Definition**: All operations in a transaction succeed or fail together.

**Key Concepts**:

- Transaction is indivisible unit of work
- Either all changes are committed or none are
- Rollback mechanism ensures atomicity
- Critical for maintaining data consistency

**Example Scenario**: Bank transfer

- Debit from Account A: $100
- Credit to Account B: $100
- If either operation fails, both must be rolled back

**Implementation Mechanisms**:

- Write-ahead logging (WAL)
- Shadow paging
- Transaction logs

### Consistency

**Definition**: Database remains in valid state before and after transaction.

**Key Concepts**:

- All database rules, constraints, and triggers are satisfied
- Referential integrity maintained
- Data validation rules enforced
- Business logic constraints preserved

**Types of Consistency**:

- **Entity Integrity**: Primary key constraints
- **Referential Integrity**: Foreign key constraints
- **Domain Integrity**: Data type and range constraints
- **User-defined Integrity**: Business rules

### Isolation

**Definition**: Concurrent transactions don't interfere with each other.

**Isolation Levels** (from weakest to strongest):

1. **Read Uncommitted**:

   - Allows dirty reads
   - Lowest isolation level
   - Best performance, worst consistency

2. **Read Committed**:

   - Prevents dirty reads
   - Allows non-repeatable reads
   - Default in many databases

3. **Repeatable Read**:

   - Prevents dirty and non-repeatable reads
   - Allows phantom reads
   - Good balance of consistency and performance

4. **Serializable**:
   - Highest isolation level
   - Prevents all read phenomena
   - Equivalent to serial execution

**Concurrency Problems**:

- **Dirty Read**: Reading uncommitted changes
- **Non-repeatable Read**: Different values on re-read
- **Phantom Read**: New rows appear in range queries

### Durability

**Definition**: Committed transactions persist even after system failure.

**Implementation Mechanisms**:

- Write-ahead logging
- Checkpointing
- Data replication
- Backup and recovery procedures

**Key Concepts**:

- Changes survive power failures
- Data written to non-volatile storage
- Recovery mechanisms restore consistent state
- Backup strategies ensure long-term durability

---

## Interview Questions

### Fundamental Concepts

1. **Q: Explain the difference between SQL and NoSQL databases.**
   **A**: SQL databases are relational, use structured schemas, support ACID properties, and use SQL for queries. NoSQL databases are non-relational, schema-flexible, often sacrifice ACID for scalability, and use various data models (document, key-value, column-family, graph).

2. **Q: What is database normalization and why is it important?**
   **A**: Normalization is organizing data to reduce redundancy and improve data integrity. It's important because it eliminates data duplication, reduces storage space, prevents update anomalies, and ensures data consistency.

3. **Q: Explain ACID properties with examples.**
   **A**:

   - **Atomicity**: Bank transfer - both debit and credit must succeed or fail together
   - **Consistency**: All constraints and rules are maintained after transaction
   - **Isolation**: Concurrent transactions don't see each other's intermediate states
   - **Durability**: Committed changes survive system crashes

4. **Q: What's the difference between clustered and non-clustered indexes?**
   **A**: Clustered index determines physical storage order of data (one per table), while non-clustered index is a separate structure pointing to data rows (multiple allowed per table).

5. **Q: Explain different types of joins with examples.**
   **A**:
   - **Inner Join**: Returns matching records from both tables
   - **Left Join**: All records from left table + matching from right
   - **Right Join**: All records from right table + matching from left
   - **Full Outer Join**: All records from both tables
   - **Cross Join**: Cartesian product of both tables

### Advanced Concepts

6. **Q: How do you handle database deadlocks?**
   **A**: Deadlock detection (timeout-based or wait-for graph), deadlock prevention (ordering resources, timeouts), and deadlock avoidance (banker's algorithm). Most databases automatically detect and resolve deadlocks by rolling back one transaction.

7. **Q: Explain different isolation levels and their trade-offs.**
   **A**: Higher isolation levels provide better consistency but lower concurrency. Read Uncommitted offers best performance but allows dirty reads. Serializable provides strongest consistency but may cause significant blocking.

8. **Q: When would you choose NoSQL over SQL?**
   **A**: Choose NoSQL for: flexible schemas, horizontal scaling requirements, high write throughput, unstructured data, rapid development cycles, or when dealing with big data and real-time applications.

9. **Q: How do you optimize database performance?**
   **A**: Proper indexing, query optimization, database normalization/denormalization, partitioning, caching, connection pooling, and regular maintenance (statistics updates, index rebuilding).

10. **Q: Explain database sharding and its challenges.**
    **A**: Sharding distributes data across multiple databases. Challenges include: cross-shard queries, rebalancing data, maintaining referential integrity, increased complexity, and potential hotspots.

### Scenario-Based Questions

11. **Q: Design a database schema for an e-commerce system.**
    **A**: Key entities: Users, Products, Categories, Orders, OrderItems, Payments, Reviews. Consider normalization, indexing strategies, and scalability requirements.

12. **Q: How would you handle a situation where reads are much more frequent than writes?**
    **A**: Use read replicas, implement caching layers, consider denormalization for read optimization, use materialized views, and optimize indexes for common read patterns.

13. **Q: Explain how you would migrate from SQL to NoSQL database.**
    **A**: Analyze current schema and queries, choose appropriate NoSQL type, design new data model, implement dual-write pattern, migrate data in phases, and gradually switch read traffic.

14. **Q: How do you ensure data consistency in a distributed database?**
    **A**: Use distributed transactions (2PC), implement eventual consistency with conflict resolution, use consensus algorithms (Raft, Paxos), or design for BASE properties instead of ACID.

15. **Q: Describe your approach to database backup and disaster recovery.**
    **A**: Regular automated backups, point-in-time recovery, geographic replication, testing recovery procedures, RTO/RPO requirements, and monitoring backup integrity.
